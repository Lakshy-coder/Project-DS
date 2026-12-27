import {env} from './config.js';
import {prisma} from './db.js';
import {TmsClient} from './tms.js';

const awb=process.env.TMS_TEST_AWB?.trim();
const key=env.TMS_API_KEY;
if(!awb)throw new Error('TMS_TEST_AWB is not set in the backend environment.');
if(!key)throw new Error('TMS_API_KEY is not set in the backend environment.');
if(env.ENABLE_EVAL_API!=='true')throw new Error('ENABLE_EVAL_API must be true for this local verification.');
if(env.ENABLE_TMS_WRITES==='true')throw new Error('Refusing to run evaluation smoke test while TMS writes are enabled.');
const base=`http://127.0.0.1:${env.PORT}`;
const ndr=await new TmsClient(key,env.TMS_BASE_URL).getNdr(awb);
const eventData=ndr.data;
const event=Array.isArray(eventData)?eventData.find(value=>value&&typeof value==='object'&&String((value as Record<string,unknown>).awb)===awb):eventData&&typeof eventData==='object'?eventData as Record<string,unknown>:null;
const expectedReason=event&&typeof event==='object'?String((event as Record<string,unknown>).reason_code??(event as Record<string,unknown>).reasonCode??''):'';
if(!expectedReason)throw new Error('TMS NDR lookup did not return a reason code for the configured test AWB.');

const initResponse=await fetch(`${base}/api/eval/conversations`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({awb,tms_api_key:key})});
const initialized=await initResponse.json() as {conversation_id?:string;messages?:{text?:string}[];error?:string};
if(!initResponse.ok||!initialized.conversation_id||!Array.isArray(initialized.messages))throw new Error(`Evaluation initialization failed with HTTP ${initResponse.status}: ${initialized.error??'invalid response contract'}`);
const conversationId=initialized.conversation_id;
const firstStored=await prisma.conversation.findUnique({where:{id:conversationId},include:{shipment:true,messages:{orderBy:{createdAt:'asc'}}}});
if(!firstStored||firstStored.shipment.awb!==awb||firstStored.shipment.reasonCode!==expectedReason||firstStored.messages.length<1)throw new Error('Initialized conversation or shipment was not persisted with the expected test shipment/reason.');

const turnResponse=await fetch(`${base}/api/eval/conversations/${encodeURIComponent(conversationId)}/messages`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:'yes'})});
const turn=await turnResponse.json() as {messages?:{text?:string}[];error?:string};
if(!turnResponse.ok||!Array.isArray(turn.messages)||turn.messages.length<1||typeof turn.messages[0]?.text!=='string')throw new Error(`Evaluation message failed with HTTP ${turnResponse.status}: ${turn.error??'invalid response contract'}`);
const persisted=await prisma.conversation.findUnique({where:{id:conversationId},include:{shipment:true,messages:{orderBy:{createdAt:'asc'}}}});
if(!persisted||persisted.shipment.awb!==awb||persisted.state!=='collect_schedule'||persisted.messages.filter(message=>message.role==='customer').length!==1||persisted.messages.filter(message=>message.role==='assistant').length<2)throw new Error('Customer turn, agent response, or conversation state was not persisted as expected.');

console.log(JSON.stringify({initialization:{httpStatus:initResponse.status,responseKeys:Object.keys(initialized).sort(),conversationId:conversationId.slice(0,8),assistantReplyCount:initialized.messages.length,persisted:true,reasonCode:persisted.shipment.reasonCode,reasonMatchesTms:expectedReason===persisted.shipment.reasonCode},messageTurn:{httpStatus:turnResponse.status,responseKeys:Object.keys(turn).sort(),messageShapeKeys:Object.keys(turn.messages[0]).sort(),assistantReplyCount:turn.messages.length,persistedCustomerMessages:persisted.messages.filter(message=>message.role==='customer').length,persistedAssistantMessages:persisted.messages.filter(message=>message.role==='assistant').length,persistedState:persisted.state,tmsWritesAttempted:false},credentials:'not logged',awb:'not logged'},null,2));
await prisma.$disconnect();
