import amqp from "amqplib";
import {randomUUID} from "node:crypto";
import {setTimeout as sleep} from "node:timers/promises";
const queue="msoa.shipping.prepare.v1";
async function open(){
 const conn=await amqp.connect(process.env.RABBITMQ_URL,{timeout:3000});
 conn.on("error",()=>{});return conn;
}
export async function prepareViaQueue(order){
 const connection=await open();
 try{
  const ch=await connection.createConfirmChannel();
  await ch.assertQueue(queue,{durable:true});
  const reply=await ch.assertQueue("",{exclusive:true,autoDelete:true});
  const correlationId=randomUUID();
  let timer,consumer;
  const result=new Promise((resolve,reject)=>{
   timer=setTimeout(()=>reject(Error("Shipping reply timed out")),6000);
   consumer=ch.consume(reply.queue,msg=>{
    if(!msg||msg.properties.correlationId!==correlationId)return;
    try{const r=JSON.parse(msg.content.toString());if(r.error)reject(Object.assign(Error(r.error),{status:r.status}));else resolve(r.shipment);}catch(e){reject(e);}
   },{noAck:true});
  });
  // Attach a handler before awaiting setup, to avoid unhandled timeout rejection.
  result.catch(()=>{});
  try{
   await consumer;
   ch.sendToQueue(queue,Buffer.from(JSON.stringify({type:"shipment.prepare",version:1,order})),{persistent:true,contentType:"application/json",correlationId,replyTo:reply.queue,messageId:correlationId});
   await ch.waitForConfirms();return await result;
  }finally{clearTimeout(timer);}
 }finally{await connection.close().catch(()=>{});}
}
export async function consumeShipments(prepare){
 for(;;){
  let conn;
  try{
   conn=await open();const ch=await conn.createConfirmChannel();
   const closed=new Promise(resolve=>conn.once("close",resolve));
   ch.on("error",()=>{});ch.on("close",()=>void conn.close().catch(()=>{}));
   await ch.assertQueue(queue,{durable:true});await ch.prefetch(1);
   await ch.consume(queue,async msg=>{
    if(!msg)return;
    let output;
    try{
     const {type,version,order}=JSON.parse(msg.content.toString());
     if(type!=="shipment.prepare"||version!==1||order?.status!=="PAID"||typeof order.id!=="string"||typeof order.userId!=="string"||!["name","city","address"].every(k=>typeof order.customer?.[k]==="string"))throw Object.assign(Error("Invalid shipment request"),{status:400});
     output={shipment:await prepare(order)};
    }catch(e){output={error:e.status?e.message:"Shipment preparation failed",status:e.status||503};}
    try{
     if(msg.properties.replyTo){ch.sendToQueue(msg.properties.replyTo,Buffer.from(JSON.stringify(output)),{correlationId:msg.properties.correlationId});await ch.waitForConfirms();}
     if(!msg.properties.replyTo&&output.status>=500){await sleep(1000);ch.nack(msg,false,true);}else ch.ack(msg);
    }catch{try{ch.nack(msg,false,true)}catch{}}
   });
   console.log("RabbitMQ shipment consumer ready");await closed;
  }catch(e){console.error("RabbitMQ:",e.message);if(conn)await conn.close().catch(()=>{});}
  await sleep(2000);
 }
}
