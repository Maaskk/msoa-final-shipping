import { Worker, MessageChannel, receiveMessageOnPort } from 'node:worker_threads';
export function postgres(name,url) {
 const {port1,port2}=new MessageChannel(); const signal=new Int32Array(new SharedArrayBuffer(4));
 const worker=new Worker(new URL('./pg-worker.mjs',import.meta.url),{workerData:{port:port2,name,url,signal},transferList:[port2]});
 function query(sql,args=[]){const before=Atomics.load(signal,0);port1.postMessage({sql,args});const deadline=Date.now()+30000;while(Date.now()<deadline){const m=receiveMessageOnPort(port1);if(m){if(m.message.error)throw Error(m.message.error);return m.message.rows;}Atomics.wait(signal,0,before,50);}throw Error('PostgreSQL worker timeout');}
 return {postgres:true,exec:sql=>query(sql),prepare:sql=>({get:(...a)=>query(sql,a)[0],all:(...a)=>query(sql,a),run:(...a)=>query(sql,a)})};
}
