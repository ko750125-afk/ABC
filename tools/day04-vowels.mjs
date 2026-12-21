import {payload,checkWav} from './gemini.mjs';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
const dest='output/gemini/day04-new';
mkdirSync(dest,{recursive:true});
const path=dest+'/vowels.wav';
if(existsSync(path)){console.log('reuse');process.exit(0)}
const req=payload('hello');
req.input[0].content=[{
type:'text',
text:'æ. ɪ. pan. pin.',
annotations:[{type:'speech_metadata',style:"In a bright friendly female animated rabbit voice and clear General American English. Teach beginning reading to a child. Say precisely four separated sounds, with a long pause between each: the isolated short /æ/ vowel as in pan, the isolated short /ɪ/ vowel as in pin, the full word pan, and the full word pin. Distinguish the two vowels clearly in General American English. Speak each sound slowly, but with no other words and no letter names."}]
}];
if(!process.env.GEMINI_API_KEY)throw Error('missing Gemini key');
const res=await fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{method:'POST',headers:{'x-goog-api-key':process.env.GEMINI_API_KEY,'content-type':'application/json'},body:JSON.stringify(req),signal:AbortSignal.timeout(180000),redirect:'error'});
const obj=await res.json();
if(!res.ok)throw Error(String(obj.error?.message||res.status).replaceAll(process.env.GEMINI_API_KEY,'***'));
const parts=obj.steps?.filter(s=>s.type==='model_output').flatMap(s=>s.content||[]).filter(p=>p.type==='audio')||[];
if(parts.length!==1)throw Error('unexpected audio result');
const wav=Buffer.from(parts[0].data,'base64');console.log('seconds',checkWav(wav,120));writeFileSync(path,wav);
