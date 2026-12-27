import {env} from './config.js';
import {TmsClient} from './tms.js';

const key=env.TMS_API_KEY;
if(!key)throw new Error('Set TMS_API_KEY in the backend environment before running the read-only sandbox check.');

const tms=new TmsClient(key,env.TMS_BASE_URL);
const requestedAwb=process.env.TMS_TEST_AWB?.trim();
const firstPage=await tms.ndrPage(1);
let pagesFetched=1;
if(typeof firstPage.next_page==='number'){await tms.ndrPage(firstPage.next_page);pagesFetched++;}
const ndrPage=requestedAwb?await tms.getNdr(requestedAwb):firstPage;
const rawEvents=ndrPage.data;
if(!Array.isArray(rawEvents)||rawEvents.length===0)throw new Error(requestedAwb?'No open NDR event found for the configured test AWB.':'The first open NDR page contained no events; configure TMS_TEST_AWB to verify a specific test shipment.');
const event=rawEvents.find(value=>value&&typeof value==='object'&&(!requestedAwb||String((value as Record<string,unknown>).awb)===requestedAwb)) as Record<string,unknown>|undefined;
if(!event)throw new Error('The NDR response did not contain the requested test AWB.');
const awb=String(event.awb??requestedAwb??'');
const reason=String(event.reason_code??event.reasonCode??'');
if(!awb||!reason)throw new Error('The NDR response is missing its AWB or reason code.');
const shipment=await tms.shipment(awb);
if(String(shipment.awb??'')!==awb)throw new Error('Shipment detail response AWB does not match the NDR event.');
const status=String(shipment.status??'');
if(!status)throw new Error('Shipment detail response is missing current status.');
console.log(JSON.stringify({authentication:'passed',ndrFetch:'passed',pagination:'passed',pagesFetched,eventCount:rawEvents.length,requestedSpecificAwb:Boolean(requestedAwb),shipmentFetch:'passed',awbSuffix:awb.slice(-4),reasonCode:reason,status},null,2));
