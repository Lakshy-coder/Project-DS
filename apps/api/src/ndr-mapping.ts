export type NdrSource='webhook'|'poll';

export function safeNdrEventPayload(source:NdrSource,event:Record<string,unknown>){
 const payload:Record<string,string>={source};
 const reason=event.reason_code??event.reasonCode;
 if(typeof reason==='string')payload.reasonCode=reason;
 if(typeof event.language==='string')payload.language=event.language;
 if(typeof event.status==='string')payload.tmsStatus=event.status;
 return payload;
}
