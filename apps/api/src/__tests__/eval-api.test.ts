import {afterEach,describe,expect,it,vi} from 'vitest';
import request from 'supertest';

describe('evaluation API contract (mock persistence and TMS read adapter)',()=>{
 afterEach(()=>{vi.doUnmock('../db.js');vi.doUnmock('../background.js');vi.doUnmock('../tms.js');vi.doUnmock('../ai.js');vi.resetModules();delete process.env.ENABLE_EVAL_API;});
 it('initializes from a TMS NDR response and continues the same conversation without issuing writes',async()=>{
  process.env.ENABLE_EVAL_API='true';
  const shipment={id:'shipment-test',awb:'TEST-AWB-READONLY',brandId:null,reasonCode:'CUSTOMER_NOT_REACHABLE',language:'en',city:null,paymentMode:'COD',customerRef:null,customerHash:null,sensitiveData:null};
  const conversation={id:'conversation-test',shipmentId:shipment.id,activeShipmentId:shipment.id,status:'active',language:'en',state:'welcome',stateData:null,optOut:false,humanOwned:false,reminderSent:false,tmsKeyCiphertext:null,shipment};
  const messages:Array<Record<string,unknown>>=[];
    let hasActiveConversation=false;
  const prisma={
  brand:{upsert:vi.fn(async()=>({id:'brand-test',name:'Sandbox Brand'}))},
  shipment:{upsert:vi.fn(async({create}:any)=>{Object.assign(shipment,{...create,id:shipment.id});return shipment;})},
    conversation:{findUnique:vi.fn(async({where}:any)=>where.activeShipmentId?(hasActiveConversation?conversation:null):where.id===conversation.id?conversation:null),create:vi.fn(async({data}:any)=>{Object.assign(conversation,data);hasActiveConversation=true;return conversation;}),update:vi.fn(async({data}:any)=>{Object.assign(conversation,data);return conversation;}),findUniqueOrThrow:vi.fn(async()=>({...conversation,shipment}))},
  message:{create:vi.fn(async({data}:any)=>{const saved={id:`message-${messages.length+1}`,createdAt:new Date(),...data};messages.push(saved);return saved;}),findMany:vi.fn(async({where,skip=0}:any)=>messages.filter(m=>m.conversationId===where.conversationId&&m.role===where.role).slice(skip)),count:vi.fn(async({where}:any)=>messages.filter(m=>m.conversationId===where.conversationId&&m.role===where.role).length)},
  timelineEvent:{create:vi.fn(async({data}:any)=>data)},
  optOutRecord:{upsert:vi.fn(async()=>({}))},
  reminderJob:{updateMany:vi.fn(async()=>({count:1}))},
 };
 const tmsWrite=vi.fn(async()=>{throw new Error('Write methods must not be called in this read-only contract test');});
 let keyUsed='';
 vi.doMock('../db.js',()=>({prisma}));
 vi.doMock('../background.js',()=>({cancelReminder:vi.fn(),scheduleReminder:vi.fn(),startBackground:vi.fn(),stopBackground:vi.fn()}));
 vi.doMock('../tms.js',()=>({TmsClient:class {constructor(public key:string){keyUsed=key;}getNdr=vi.fn(async()=>({data:[{awb:'TEST-AWB-READONLY',reason_code:'CUSTOMER_NOT_REACHABLE',language:'en',brand:'Sandbox Brand',payment_mode:'COD'}]}));write=tmsWrite;static idempotencyKey(){return'mock-idempotency';}}}));
 vi.doMock('../ai.js',()=>({safeReply:vi.fn(async({approvedReply}:any)=>approvedReply)}));
 const {app}=await import('../server.js');
 const initialized=await request(app).post('/api/eval/conversations').send({awb:'TEST-AWB-READONLY',tms_api_key:'mock-only-secret'});
 expect(initialized.status).toBe(200);
 expect(initialized.body).toMatchObject({conversation_id:'conversation-test'});
 expect(initialized.body.messages).toHaveLength(1);
 expect(JSON.stringify(initialized.body)).not.toContain('mock-only-secret');
    expect(keyUsed).toBe('mock-only-secret');
 expect(prisma.shipment.upsert).toHaveBeenCalledOnce();
 expect(prisma.conversation.create).toHaveBeenCalledOnce();
 expect(prisma.message.create).toHaveBeenCalledOnce();
 const id=initialized.body.conversation_id;
 const turn=await request(app).post(`/api/eval/conversations/${id}/messages`).send({text:'yes'});
 expect(turn.status).toBe(200);
 expect(turn.body.messages).toHaveLength(1);
 expect(conversation.id).toBe(id);
 expect(conversation.state).toBe('collect_schedule');
 expect(prisma.conversation.update).toHaveBeenCalled();
  const stop=await request(app).post(`/api/eval/conversations/${id}/messages`).send({text:"don't message me again"});
  expect(stop.status).toBe(200);
  expect(conversation.optOut).toBe(true);
  expect(conversation.status).toBe('opted_out');
  expect(prisma.optOutRecord.upsert).toHaveBeenCalledOnce();
 expect(tmsWrite).not.toHaveBeenCalled();
 });
});
