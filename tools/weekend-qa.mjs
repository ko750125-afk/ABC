import {chromium} from 'playwright';import assert from 'node:assert/strict';import{mkdirSync}from'node:fs';
const day=Number(process.argv[2]||6),mobile=process.argv.includes('--mobile'),origin=process.argv.find(x=>x.startsWith('http'))||'http://127.0.0.1:4317';
const b=await chromium.launch({channel:'chrome',headless:true});mkdirSync('output/playwright',{recursive:true});
const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:860},isMobile:mobile,hasTouch:mobile});const errors=[];
p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+':'+r.url())});p.setDefaultTimeout(45000);
const shot=async n=>{await p.screenshot({path:'output/playwright/day'+day+(mobile?'m-':'-')+n+'.jpg',fullPage:true,quality:90});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+n)};
try{
 await p.goto(origin);await p.evaluate(()=>{
 localStorage.clear();
 localStorage.setItem('abc.island.day01.v2',JSON.stringify({position:7,step:0,date:'2000-01-01',answers:[],spoken:{},queue:[]}));
 localStorage.setItem('abc.island.day02.v1',JSON.stringify({version:2,index:27,record:[],completedAt:'2000-01-01'}));
 localStorage.setItem('abc.island.day03.v1',JSON.stringify({version:2,index:25,record:[],completedAt:'2000-01-01'}));
 localStorage.setItem('abc.island.day04.v1',JSON.stringify({version:2,index:28,record:[],completedAt:'2000-01-01'}));
 localStorage.setItem('abc.island.day05.v1',JSON.stringify({version:2,index:34,record:[],completedAt:'2000-01-01'}));
 localStorage.setItem('abc.island.day06.v1',JSON.stringify({version:2,index:21,record:[],done:true,completedAt:'2000-01-01'}));
 });
 await p.evaluate(d=>localStorage.removeItem('abc.island.day0'+d+'.v1'),day);await p.reload();await p.locator('.start:enabled').waitFor();
 await p.getByRole('button',{name:new RegExp('^DAY 0'+day)}).click();
 const end=day===6?21:19,answers={14:'cat',15:'mat',16:'map',17:'map',18:'cat',19:'mat'};
 for(let i=0;i<=end;i++){
  await p.waitForFunction(([d,n])=>JSON.parse(localStorage.getItem('abc.island.day0'+d+'.v1')||'{"index":0}').index===n,[day,i]);
  console.log('DAY',day,'STEP',i,mobile?'mobile':'desktop');
  if(i===0){await p.locator('canvas').waitFor();await p.waitForTimeout(1200);await shot('opening')}
  if(i===end){await p.getByText('DAY 0'+day+' 모험 완료!').waitFor();await shot('finish');break}
  if((day===6&&i===12)||(day===7&&i===15)){
   await p.getByRole('button',{name:'쉬었다 할래'}).click();await p.reload();await p.locator('.start:enabled').waitFor();await p.getByRole('button',{name:new RegExp('^DAY 0'+day)}).click();await p.getByRole('button',{name:'계속할래'}).click();continue;
  }
  if((day===6&&[4,5,6].includes(i))||(day===7&&[2,4,7,17].includes(i))){
   if(i===2&&day===7){assert(!(await p.locator('.coach canvas').count()));await shot('name-question')}
   await p.getByRole('button',{name:'말했어!'}).click();continue;
  }
  if((day===6&&i===8)||(day===7&&i===6)){
   await p.locator('.pick button:enabled').first().waitFor();await p.getByRole('button',{name:'사과',exact:true}).click();await p.getByText('친구의 부탁을 다시 들어 봐.').waitFor();
   await p.getByRole('button',{name:'공',exact:true}).click();await p.getByRole('button',{name:'다음',exact:true}).click({timeout:45000});if(day===6)await shot('seller');continue;
  }
  if(day===6&&i===10){
   await p.getByRole('button',{name:'사과',exact:true}).click();await p.getByText('An apple, please.').waitFor();await shot('customer');
   await p.getByRole('button',{name:'말했어! 물건 받기'}).click();await p.getByRole('button',{name:'고맙다고 말했어!'}).click();continue;
  }
  if(day===6&&i in answers){
   await p.locator('.pick button:enabled').first().waitFor();
   if(i===17)await p.getByRole('button',{name:'cat',exact:true}).click();
   await p.getByRole('button',{name:answers[i],exact:true}).click();
   await p.getByRole('button',{name:'다음',exact:true}).click();continue;
  }
  if(day===7&&[9,10,12].includes(i)){
   assert.equal(await p.locator('.pick img').count(),0,'read must hide pictures');
   await p.getByRole('button',{name:'읽어 봤어!'}).click();await p.getByRole('button',{name:i===12?'도움이 필요해':'혼자 읽었어'}).click();
   if(i===12){await shot('cap-meaning');await p.getByRole('button',{name:'고양이',exact:true}).click()}
   const choice=i===9?'고양이':i===10?'지도':'모자';await p.getByRole('button',{name:choice,exact:true}).click();await p.getByRole('button',{name:'다음',exact:true}).click();continue;
  }
  if(day===7&&i===13){await p.getByRole('button',{name:'다음으로'}).click({timeout:45000});continue}
  await p.getByRole('button',{name:'다음 모험'}).click({timeout:90000});
 }
 assert.deepEqual(errors,[]);const progress=await p.evaluate(d=>JSON.parse(localStorage.getItem('abc.island.day0'+d+'.v1')),day);
 assert(progress.done);assert(progress.completedAt);if(day===6)assert.deepEqual(progress.record,[false,true,true]);else assert.deepEqual(progress.reads.map(x=>[x.word,x.self,x.meaning]),[['cat','alone',true],['map','alone',true],['cap','help',false]]);
 console.log('DAY',day,'complete',mobile?'mobile':'desktop');
}finally{await b.close()}
