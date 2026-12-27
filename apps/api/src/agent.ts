export type Lang='en'|'hi'|'hinglish'|'ta';
export type Reason='CUSTOMER_NOT_REACHABLE'|'ADDRESS_ISSUE'|'FUTURE_DELIVERY_REQUESTED'|'CUSTOMER_REFUSED'|'COD_NOT_READY';
export function detectLanguage(text:string,fallback:Lang='en'):Lang { if(/[\u0B80-\u0BFF]/u.test(text))return'ta'; if(/[\u0900-\u097F]/u.test(text))return'hi'; if(/\b(haan|nahi|kal|parso|subah|dopahar|shaam|bhej|kar|ghar|chahiye|mat|bhai)\b/i.test(text))return'hinglish'; return fallback; }
const responses:Record<Lang,Record<string,string>>={en:{welcome:'Hello, we could not complete your delivery. Would you still like to receive your shipment?',
    ask_date:'What delivery date and time slot works for you? Please choose morning, afternoon, or evening.',
    ask_address:'Please share your corrected address using the secure address form.',
    ask_confirm:'Please confirm: should we proceed with this delivery update?',
    done:'Thank you. Your request has been recorded.',
    refuse:'Understood. We will handle this request respectfully.',
    stop:'You are opted out and will not receive further automated messages.',
    generic:'I can help with delivery timing, address correction, or prepaid delivery. Which would you prefer?',
    reminder:'A quick reminder about your delivery. Would you still like to resolve it?',
    human:'I have handed this conversation to our operations team.'},
    hi:{welcome:'नमस्ते, हम आपका पार्सल डिलीवर नहीं कर पाए। क्या आप अभी भी इसे प्राप्त करना चाहते हैं?',
        ask_date:'आपके लिए कौन-सी तारीख और समय ठीक रहेगा—सुबह, दोपहर या शाम?',
        ask_address:'कृपया सुरक्षित पता फ़ॉर्म में अपना सही पता भरें।',
        ask_confirm:'कृपया पुष्टि करें: क्या हम यह डिलीवरी अपडेट करें?',
        done:'धन्यवाद। आपका अनुरोध दर्ज कर लिया गया है।',
        refuse:'समझ गया। हम आपके अनुरोध का सम्मान करेंगे।',
        stop:'आपको आगे कोई स्वचालित संदेश नहीं भेजा जाएगा।',
        generic:'मैं डिलीवरी का समय, पता सुधार या ऑनलाइन भुगतान में मदद कर सकता हूँ।',
        reminder:'डिलीवरी के बारे में एक याद दिलाना—क्या आप इसे हल करना चाहेंगे?',
        human:'मैंने यह बातचीत हमारी ऑपरेशंस टीम को सौंप दी है।'},
        hinglish:{welcome:'Hi, delivery attempt complete nahi ho paya. Kya aap abhi bhi parcel receive karna chahenge?',
            ask_date:'Aapke liye kaunsi date aur slot sahi rahega—morning, afternoon ya evening?',
            ask_address:'Secure address form mein apna correct address share karein.',
            ask_confirm:'Confirm karein: kya hum ye delivery update proceed karein?',
            done:'Thanks, aapka request record ho gaya hai.',
            refuse:'Samajh gaya. Hum aapke decision ka respect karenge.',
            stop:'Aap opt out ho gaye hain; ab automated messages nahi bheje jayenge.',
            generic:'Main delivery timing, address correction ya prepaid payment mein help kar sakta hoon.',
            reminder:'Delivery ke baare mein ek reminder. Kya aap ise resolve karna chahenge?',
            human:'Maine conversation operations team ko assign kar di hai.'},
            ta:{welcome:'வணக்கம், உங்கள் பார்சலை வழங்க முடியவில்லை. இன்னும் பெற விரும்புகிறீர்களா?',
                ask_date:'உங்களுக்கு எந்த தேதி மற்றும் நேரம் வசதியாக இருக்கும்—காலை, மதியம் அல்லது மாலை?',
                ask_address:'பாதுகாப்பான முகவரி படிவத்தில் சரியான முகவரியை உள்ளிடவும்.',
                ask_confirm:'உறுதிப்படுத்தவும்: இந்த விநியோக மாற்றத்தை தொடரலாமா?',
                done:'நன்றி. உங்கள் கோரிக்கை பதிவு செய்யப்பட்டது.',
                refuse:'புரிந்துகொண்டேன். உங்கள் முடிவை மதிக்கிறோம்.',
                stop:'நீங்கள் விலகியுள்ளீர்கள். இனி தானியங்கி செய்திகள் வராது.',
                generic:'விநியோக நேரம், முகவரி திருத்தம் அல்லது முன்பணம் செலுத்த உதவ முடியும்.',
                reminder:'உங்கள் விநியோகம் பற்றி நினைவூட்டல். தீர்க்க விரும்புகிறீர்களா?',
                human:'இந்த உரையாடலை எங்கள் செயல்பாட்டு குழுவிடம் ஒப்படைத்துள்ளேன்.'}};
export function isStop(t:string){const value=t.trim().toLowerCase();return /^(?:stop|unsubscribe|opt\s*out|cancel\s+messages?)\s*[.!]?$/i.test(value)||/^(?:please\s+)?(?:stop|don't|do not)\s+(?:contact(?:ing)?|text(?:ing)?|messag(?:e|ing)|send(?:ing)?\s+(?:me\s+)?messages?)(?:\s+(?:me|again|anymore))*\s*[.!]?$/i.test(value)||/(?:संदेश|मैसेज|मैसेजेस).*(?:मत भेज|बंद करो|नहीं चाहिए)|(?:செய்தி|தானியங்கி செய்தி).*(?:அனுப்பாத|நிறுத்து)|(?:செய்தி|குறுஞ்செய்தி).*(?:வேண்டாம்|நிறுத்த)/u.test(value);}
export function isAbusive(t:string){return /\b(fuck|shit|idiot|abuse)\b/i.test(t);}
export function isExplicitYes(t:string){return /\b(yes|yeah|yep|haan|ha|ji|theek|ok|okay|confirm)\b/i.test(t)||/(?:करें|हाँ|जी|ಆಯಿತು|ஆமாம்|ஆம்|சரி|ठीक है|जी हाँ)/u.test(t);}
export function isExplicitNo(t:string){return /\b(no|nope|nahi|nahin|don't|do not)\b/i.test(t)||/(?:नहीं|வேண்டாம்|இல்லை|मत भेज|नहीं लेना)/u.test(t);}
export function isRefusal(t:string){return /never ordered|didn.t order|don't want|do not want|refuse|नहीं चाहिए|ऑर्डर नहीं|मत भेज|नहीं लेना|வேண்டாம்|ஆர்டர் செய்யவில்லை|பெற விரும்பவில்லை/i.test(t);}
export function isDiscount(t:string){return /discount|refund|cashback|छूट|रिफंड|தள்ளுபடி/i.test(t);}
export function parseSlot(t:string){const s=t.toLowerCase();return /morning|காலை|सुबह|\bsubah\b/.test(s)?'morning':/afternoon|மதியம்|दोपहर|\bdopahar\b/.test(s)?'afternoon':/evening|மாலை|शाम|\b(shaam|sanjh)\b/.test(s)?'evening':null;}
export function parseDeliveryDate(text:string,now=new Date()):string|null {
 const value=text.trim().toLowerCase();
 const iso=value.match(/\b(20\d\d)-(\d\d)-(\d\d)\b/);
 if(iso){const year=Number(iso[1]),month=Number(iso[2]),day=Number(iso[3]);const date=new Date(Date.UTC(year,month-1,day));return date.getUTCFullYear()===year&&date.getUTCMonth()===month-1&&date.getUTCDate()===day?`${iso[1]}-${iso[2]}-${iso[3]}`:null;}
 let offset:number|null=null;
 if(/\b(day after tomorrow|parso)\b|परसों|நாளை மறுநாள்/.test(value))offset=2;
 else if(/\b(tomorrow|tmrw|tomm?\.?|kal)\b|कल|நாளை/.test(value))offset=1;
 else if(/\b(today)\b|आज|இன்று/.test(value))offset=0;
 if(offset===null)return null;
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const part=(type:string)=>Number(parts.find(item=>item.type===type)?.value??0);
 const date=new Date(Date.UTC(part('year'),part('month')-1,part('day')+offset));
 return `${date.getUTCFullYear()}-${String(date.getUTCMonth()+1).padStart(2,'0')}-${String(date.getUTCDate()).padStart(2,'0')}`;
}
export function localized(lang:Lang,key:string){return responses[lang][key]??responses.en[key];}
export function openingMessage(reason:Reason,lang:Lang){const messages:Record<Lang,Record<Reason,string>>={en:{CUSTOMER_NOT_REACHABLE:'Hello, we could not reach you during the delivery attempt. Would you still like to receive your shipment?',FUTURE_DELIVERY_REQUESTED:'Hello, we could not deliver your shipment at the requested time. Which delivery date and slot work for you?',ADDRESS_ISSUE:'Hello, delivery could not be completed because of an address issue. Please use our secure form to correct the address.',COD_NOT_READY:'Hello, your cash-on-delivery shipment could not be completed. You can choose online prepaid payment instead. Would you like to proceed?',CUSTOMER_REFUSED:'Hello, the courier marked this shipment as refused. Would you still like to receive it? We will respect your choice.'},hi:{CUSTOMER_NOT_REACHABLE:'नमस्ते, डिलीवरी के समय आपसे संपर्क नहीं हो पाया। क्या आप अभी भी पार्सल लेना चाहते हैं?',FUTURE_DELIVERY_REQUESTED:'नमस्ते, अनुरोधित समय पर डिलीवरी नहीं हो पाई। कौन-सी तारीख और समय आपके लिए ठीक रहेगा?',ADDRESS_ISSUE:'नमस्ते, पते की समस्या के कारण डिलीवरी नहीं हो पाई। कृपया सुरक्षित फ़ॉर्म में सही पता भरें।',COD_NOT_READY:'नमस्ते, कैश-ऑन-डिलीवरी पार्सल डिलीवर नहीं हो पाया। आप ऑनलाइन प्रीपेड भुगतान चुन सकते हैं। क्या आप ऐसा करना चाहेंगे?',CUSTOMER_REFUSED:'नमस्ते, पार्सल अस्वीकार किया गया था। क्या आप इसे अभी भी लेना चाहते हैं? हम आपके निर्णय का सम्मान करेंगे।'},hinglish:{CUSTOMER_NOT_REACHABLE:'Hi, delivery ke time aapse contact nahi ho paya. Kya aap abhi bhi parcel receive karna chahenge?',FUTURE_DELIVERY_REQUESTED:'Hi, requested time par delivery nahi ho payi. Kaunsi date aur slot aapke liye theek rahegi?',ADDRESS_ISSUE:'Hi, address issue ki wajah se delivery nahi ho payi. Secure form mein correct address share karein.',COD_NOT_READY:'Hi, COD delivery complete nahi ho payi. Aap online prepaid payment choose kar sakte hain. Kya aap proceed karna chahenge?',CUSTOMER_REFUSED:'Hi, courier ne shipment refused mark ki. Kya aap parcel abhi bhi lena chahenge? Hum aapke decision ka respect karenge.'},ta:{CUSTOMER_NOT_REACHABLE:'வணக்கம், விநியோகத்தின் போது உங்களைத் தொடர்புகொள்ள முடியவில்லை. இன்னும் பார்சலைப் பெற விரும்புகிறீர்களா?',FUTURE_DELIVERY_REQUESTED:'வணக்கம், கேட்ட நேரத்தில் விநியோகம் முடியவில்லை. எந்த தேதி மற்றும் நேரம் வசதியாக இருக்கும்?',ADDRESS_ISSUE:'வணக்கம், முகவரி சிக்கலால் விநியோகம் முடியவில்லை. பாதுகாப்பான படிவத்தில் சரியான முகவரியை உள்ளிடவும்.',COD_NOT_READY:'வணக்கம், பணம் செலுத்தி பெறும் பார்சலை வழங்க முடியவில்லை. ஆன்லைனில் முன்பணம் செலுத்தலாம். தொடர விரும்புகிறீர்களா?',CUSTOMER_REFUSED:'வணக்கம், பார்சல் மறுக்கப்பட்டதாக பதிவு செய்யப்பட்டுள்ளது. இன்னும் பெற விரும்புகிறீர்களா? உங்கள் முடிவை மதிக்கிறோம்.'}};return messages[lang][reason];}
export function decide(text:string,reason:Reason,state:string,lang:Lang){const t=text.trim();if(isStop(t))return{reply:localized(lang,'stop'),action:'opt_out'};if(isAbusive(t))return{reply:localized(lang,'refuse'),action:'close_politely'};if(isDiscount(t))return{reply:localized(lang,'generic'),action:'redirect'};
 if(reason==='COD_NOT_READY'&&(/prepaid|online|pay online|ऑनलाइन|முன்பணம்/i.test(t)||(state==='welcome'&&isExplicitYes(t))))return{reply:localized(lang,'ask_confirm'),action:'confirm_prepaid'};
 if(reason==='ADDRESS_ISSUE')return{reply:localized(lang,'ask_address'),action:'collect_address'};
 if(reason==='CUSTOMER_REFUSED'&&isRefusal(t))return{reply:localized(lang,'ask_confirm'),action:'confirm_rto'};
 if(reason==='CUSTOMER_NOT_REACHABLE'||reason==='FUTURE_DELIVERY_REQUESTED'){if(state==='welcome'&&isExplicitYes(t))return{reply:localized(lang,'ask_date'),action:'collect_schedule'};const slot=parseSlot(t);const date=parseDeliveryDate(t);if(slot&&date)return{reply:localized(lang,'ask_confirm'),action:'confirm_reattempt',date,slot};if(isExplicitNo(t))return{reply:localized(lang,'refuse'),action:'close_politely'};if(state==='collect_schedule'||slot||date)return{reply:localized(lang,'ask_date'),action:'collect_schedule',...(date?{date}:{}),...(slot?{slot}:{})};}
 if(isExplicitYes(t)&&state==='confirm' )return{reply:localized(lang,'done'),action:'confirmed'};if(isExplicitNo(t))return{reply:localized(lang,'refuse'),action:'close_politely'};return{reply:localized(lang,'generic'),action:'clarify'};}
