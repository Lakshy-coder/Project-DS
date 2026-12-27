import { createHash, randomUUID } from 'node:crypto';
import {Redis} from 'ioredis';
import { env } from './config.js';
type Json = Record<string, unknown>;
const sleep = (ms:number) => new Promise(resolve=>setTimeout(resolve,ms));
export class MemoryRateLimiter { private buckets=new Map<string,number[]>(); consume(key:string,now=Date.now()){const old=(this.buckets.get(key)??[]).filter(t=>now-t<60_000);if(old.length>=30){this.buckets.set(key,old);return Math.max(20,60_000-(now-old[0]));}old.push(now);this.buckets.set(key,old);return 0;} }
class KeyLimiter { private memory=new MemoryRateLimiter(); private redis=env.NODE_ENV==='test'?null:new Redis(env.REDIS_URL,{lazyConnect:true,maxRetriesPerRequest:2}); async take(key:string) { if(this.redis){const bucket=`tms-rate:${key}`;for(;;){const now=Date.now();const member=`${now}:${randomUUID()}`;const wait=await this.redis.eval("redis.call('ZREMRANGEBYSCORE',KEYS[1],'-inf',ARGV[1]-60000); local n=redis.call('ZCARD',KEYS[1]); if n < 30 then redis.call('ZADD',KEYS[1],ARGV[1],ARGV[2]); redis.call('PEXPIRE',KEYS[1],70000); return 0 else local first=redis.call('ZRANGE',KEYS[1],0,0,'WITHSCORES'); return math.max(20,tonumber(first[2])+60000-tonumber(ARGV[1])) end",1,bucket,now,member) as number;if(wait<=0)return;await sleep(wait);}}for(;;){const wait=this.memory.consume(key);if(wait<=0)return;await sleep(wait);}} }
const limiter=new KeyLimiter();
export class TmsError extends Error { constructor(message:string, public status?:number){super(message);} }
export class TmsClient {
 constructor(private key:string, private base=env.TMS_BASE_URL) { if(!key) throw new Error('TMS API key is required'); }
 private async request<T>(method:string,path:string,body?:Json,idempotencyKey?:string):Promise<T>{
  let last:unknown;
  for(let attempt=0;attempt<5;attempt++){
   await limiter.take(createHash('sha256').update(this.key).digest('hex'));
   try { const res=await fetch(new URL(path,this.base),{method,headers:{Authorization:`Bearer ${this.key}`,'Content-Type':'application/json',...(idempotencyKey?{'Idempotency-Key':idempotencyKey}:{})},...(body?{body:JSON.stringify(body)}:{})});
    if(res.status===429){const value=res.headers.get('retry-after')??'1';const seconds=Number(value);const retry=Number.isFinite(seconds)?seconds*1000:Math.max(1000,Date.parse(value)-Date.now());await sleep(Math.min(60_000,Math.max(1000,retry)));continue;}
    if([500,502,503,504].includes(res.status)){last=new TmsError(`TMS server error ${res.status}`,res.status);await sleep(Math.min(8000,250*2**attempt+Math.random()*250));continue;}
    if(!res.ok) throw new TmsError(`TMS request failed (${res.status})`,res.status);
    if(res.status===204)return undefined as T;
    return await res.json() as T;
   } catch(e){ if(e instanceof TmsError && e.status && e.status<500) throw e; last=e; if(attempt<4) await sleep(Math.min(8000,250*2**attempt+Math.random()*250)); }
  } throw last instanceof Error?last:new Error('TMS request exhausted retries');
 }
 async ndrPage(page=1){const result=await this.request<Json>('GET',`/v1/ndr?status=open&per_page=50&page=${page}`);if(!Array.isArray(result.data)||!(result.next_page===null||Number.isInteger(result.next_page)))throw new TmsError('TMS NDR response has an invalid pagination envelope');return{data:result.data,next_page:result.next_page as number|null,page:result.page,per_page:result.per_page,total:result.total};}
 async getNdr(awb:string){return this.request<Json>('GET',`/v1/ndr?status=open&per_page=50&page=1&awb=${encodeURIComponent(awb)}`);}
 async listAllNdr(){const all:unknown[]=[];let page:number|null=1;while(page!==null){const result=await this.ndrPage(page);all.push(...result.data);page=result.next_page;}return all;}
 shipment(awb:string){return this.request<Json>('GET',`/v1/shipments/${encodeURIComponent(awb)}`);}
 pincode(code:string){return this.request<Json>('GET',`/v1/pincodes/${encodeURIComponent(code)}`);}
 write(awb:string,action:'reattempt'|'address'|'payment-mode'|'rto'|'opt-out',payload:Json,key:string){return this.request<Json>('POST',`/v1/shipments/${encodeURIComponent(awb)}/${action}`,payload,key);}
 webhook(url:string){return this.request<Json>('POST','/v1/webhooks',{url});}
 static idempotencyKey(awb:string,action:string,conversationId:string){return createHash('sha256').update(`${awb}:${action}:${conversationId}`).digest('hex');}
 static freshId(){return randomUUID();}
}
