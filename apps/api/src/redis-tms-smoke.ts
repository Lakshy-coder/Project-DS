import {createHash} from 'node:crypto';
import {Queue} from 'bullmq';
import {Redis} from 'ioredis';
import {env} from './config.js';
import {TmsClient} from './tms.js';

if(env.NODE_ENV==='test')throw new Error('Set NODE_ENV=development to exercise the Redis-backed TMS limiter.');
if(!env.TMS_API_KEY)throw new Error('TMS_API_KEY is missing from backend environment.');
const awb=process.env.TMS_TEST_AWB?.trim();
if(!awb)throw new Error('TMS_TEST_AWB is missing from backend environment.');
const redis=new Redis(env.REDIS_URL,{lazyConnect:true,maxRetriesPerRequest:2});
const queue=new Queue('dellivery-jobs',{connection:redis.duplicate()});
try{
 await redis.connect();
 const ping=await redis.ping();
 if(ping!=='PONG')throw new Error('Redis PING did not return PONG.');
 await queue.waitUntilReady();
 const counts=await queue.getJobCounts('waiting','active','delayed','completed','failed');
 await new TmsClient(env.TMS_API_KEY,env.TMS_BASE_URL).getNdr(awb);
 const rateKey=`tms-rate:${createHash('sha256').update(env.TMS_API_KEY).digest('hex')}`;
 const [limiterEntries,limiterTtl]=await Promise.all([redis.zcard(rateKey),redis.pttl(rateKey)]);
 if(limiterEntries<1||limiterTtl<=0)throw new Error('TMS read request did not register a Redis-backed rate-limit entry.');
 console.log(JSON.stringify({redisPing:ping,bullmqQueueReady:true,queueCounts:counts,redisRateLimiter:'active',rateLimitEntries:limiterEntries,rateLimitKeyTtlMs:limiterTtl,tmsMethod:'GET only',credentials:'not logged',awb:'not logged'},null,2));
}finally{await queue.close();await redis.quit();}
