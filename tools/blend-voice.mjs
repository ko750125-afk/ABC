import {payload,checkWav} from './gemini.mjs';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
const dest='output/gemini/blend';
mkdirSync(dest,{recursive:true});
const path=dest+'/coco.wav';
if(existsSync(path)){console.log('reuse');process.exit(0)}
const req=payload('hello');
req.input[0].content=[{
type:'text',
text:'k. æ. t. cat. m. æ. t. mat.',
annotations:[{type:'speech_metadata',style:"In a bright friendly female animated rabbit voice and clear General American English. Teach beginning reading to a child. Say precisely eight separated sounds, with a long pause between each: the isolated /k/ consonant without adding a vowel, the isolated short /æ/ vowel as in cat, the isolated /t/ consonant without adding a vowel, the word cat, the isolated /m/ consonant with closed lips, the isolated short /æ/ vowel as in mat, the isolated /t/ consonant without adding a vowel, the word mat. Speak each sound slowly, but with no other words and no letter names."}]
}];
if(!process.env.GEMINI_API_KEY)throw Error('missing Gemini key');
const res=await fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{method:'POST',headers:{'x-goog-api-key':process.env.GEMINI_API_KEY,'content-type':'application/json'},body:JSON.stringify(req),signal:AbortSignal.timeout(180000),redirect:'error'});
const obj=await res.json();
if(!res.ok)throw Error(String(obj.error?.message||res.status).replaceAll(process.env.GEMINI_API_KEY,'***'));
const parts=obj.steps?.filter(s=>s.type==='model_output').flatMap(s=>s.content||[]).filter(p=>p.type==='audio')||[];
if(parts.length!==1)throw Error('unexpected audio result');
const wav=Buffer.from(parts[0].data,'base64');console.log('seconds',checkWav(wav,120));writeFileSync(path,wav);
