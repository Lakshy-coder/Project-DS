import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto';
const key=(secret:string)=>createHash('sha256').update(secret).digest();
export function encrypt(value:string,secret:string){const iv=randomBytes(12);const cipher=createCipheriv('aes-256-gcm',key(secret),iv);const data=Buffer.concat([cipher.update(value,'utf8'),cipher.final()]);return Buffer.concat([iv,cipher.getAuthTag(),data]);}
export function decrypt(value:Buffer,secret:string){const decipher=createDecipheriv('aes-256-gcm',key(secret),value.subarray(0,12));decipher.setAuthTag(value.subarray(12,28));return Buffer.concat([decipher.update(value.subarray(28)),decipher.final()]).toString('utf8');}
export function maskPii(text:string){return text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,'[EMAIL]').replace(/(?:\+?91[\s-]?)?[6-9]\d{9}/g,'[PHONE]').replace(/\b\d{6}\b/g,'[PINCODE]');}
