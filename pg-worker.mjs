import { workerData } from 'node:worker_threads';
import pg from 'pg';
import { Kafka } from 'kafkajs';
const {port, name, url, signal}=workerData;
const client=new pg.Client({connectionString:url});
const events=new pg.Client({connectionString:url});
await client.connect();
await client.query(`CREATE TABLE IF NOT EXISTS documents(id TEXT PRIMARY KEY, body TEXT NOT NULL); CREATE TABLE IF NOT EXISTS outbox(event_id BIGSERIAL PRIMARY KEY, body JSONB NOT NULL);`);
const translate=s=>s.replace(/\?/g,()=>'$'+(++i)); let i=0;
port.on('message',async ({sql,args})=>{try {i=0; const r=await client.query(translate(sql),args); port.postMessage({rows:r.rows});} catch(e){port.postMessage({error:e.message});} finally {Atomics.add(signal,0,1);Atomics.notify(signal,0);}});
if(process.env.KAFKA_BROKERS && name!=='analytics' && name!=='auth') {
 const kafka=new Kafka({clientId:name,brokers:process.env.KAFKA_BROKERS.split(',')});
 const producer=kafka.producer();
 (async()=>{await events.connect(); await producer.connect(); for(;;){try {await events.query('BEGIN'); const {rows}=await events.query('SELECT * FROM outbox ORDER BY event_id LIMIT 100 FOR UPDATE SKIP LOCKED'); for(const row of rows){await producer.send({topic:'msoa.events',messages:[{key:name+':'+row.body.id,value:JSON.stringify({...row.body,service:name,eventId:name+':'+row.event_id})}]}); await events.query('DELETE FROM outbox WHERE event_id=$1',[row.event_id]);} await events.query('COMMIT');}catch(e){await events.query('ROLLBACK').catch(()=>{});console.error(e.message);} await new Promise(r=>setTimeout(r,500));}})().catch(console.error);
}
