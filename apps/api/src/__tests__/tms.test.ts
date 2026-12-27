import {describe,it,expect,vi,afterEach} from 'vitest';
import {MemoryRateLimiter,TmsClient} from '../tms.js';
import {reflectedWrite} from '../write-recovery.js';
import {safeNdrEventPayload} from '../ndr-mapping.js';
describe('TMS adapter',()=>{
 afterEach(()=>vi.unstubAllGlobals());
 it('sends bearer authorization and persistent idempotency key on writes',async()=>{let seen:RequestInit|undefined;vi.stubGlobal('fetch',vi.fn(async(_input:RequestInfo|URL,init?:RequestInit)=>{seen=init;return new Response(JSON.stringify({ok:true}),{status:200,headers:{'Content-Type':'application/json'}});}));await new TmsClient('sandbox-key','https://tms.example').write('AWB123','reattempt',{date:'2026-12-28',slot:'morning',note:'confirmed'},'persisted-key');const headers=seen?.headers as Record<string,string>;expect(headers.Authorization).toBe('Bearer sandbox-key');expect(headers['Idempotency-Key']).toBe('persisted-key');});
 it('follows next_page until null',async()=>{let calls=0;vi.stubGlobal('fetch',vi.fn(async()=>{calls++;return new Response(JSON.stringify({data:[{page:calls}],next_page:calls===1?2:null}),{status:200,headers:{'Content-Type':'application/json'}});}));const rows=await new TmsClient('sandbox-key','https://tms.example').listAllNdr();expect(calls).toBe(2);expect(rows).toHaveLength(2);});
 it('limits requests to 30 per rolling minute and releases after expiry',()=>{const limiter=new MemoryRateLimiter();const start=1_000_000;for(let i=0;i<30;i++)expect(limiter.consume('tenant',start+i)).toBe(0);expect(limiter.consume('tenant',start+30)).toBeGreaterThan(0);expect(limiter.consume('tenant',start+60_001)).toBe(0);});
});
describe('ambiguous TMS write recovery',()=>{
 it('matches reattempt only when both scheduled date and slot match',()=>{expect(reflectedWrite('reattempt',{next_attempt:{date:'2026-12-28',slot:'morning'}},{date:'2026-12-28',slot:'morning'})).toBe(true);expect(reflectedWrite('reattempt',{next_attempt:{date:'2026-12-28',slot:'evening'}},{date:'2026-12-28',slot:'morning'})).toBe(false);});
 it('matches address fields exactly and accepts numeric pincode representation',()=>{const payload={line1:'4 Main Road',landmark:'Near park',city:'Chennai',pincode:'600001'};expect(reflectedWrite('address',{address:{...payload,pincode:600001}},payload)).toBe(true);expect(reflectedWrite('address',{address:{...payload,line1:'4 Other Road'}},payload)).toBe(false);});
 it('uses exact documented state fields for payment, RTO and opt-out',()=>{expect(reflectedWrite('payment-mode',{payment_mode:'PREPAID'},{})).toBe(true);expect(reflectedWrite('rto',{status:'rto'},{})).toBe(true);expect(reflectedWrite('opt-out',{opted_out:true},{})).toBe(true);expect(reflectedWrite('opt-out',{status:'opted_out'},{})).toBe(false);});
});
describe('NDR event persistence mapping',()=>{
 it('keeps useful event metadata and excludes customer and address PII',()=>{const payload=safeNdrEventPayload('poll',{reason_code:'CUSTOMER_NOT_REACHABLE',language:'en',status:'NDR',awb:'AWB-PRIVATE',customer:{phone:'9999999999',name:'Private Name'},address:{line1:'Private Road',pincode:'600001'}});expect(payload).toEqual({source:'poll',reasonCode:'CUSTOMER_NOT_REACHABLE',language:'en',tmsStatus:'NDR'});expect(JSON.stringify(payload)).not.toMatch(/AWB-PRIVATE|9999999999|Private Name|Private Road|600001/);});
});
