import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const origin=process.argv.find(x=>x.startsWith('http')) || 'http://127.0.0.1:4317';
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
 for(const mobile of [false,true]) {
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:860},isMobile:mobile,hasTouch:mobile});
  const errors=[]; p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+':'+r.url())});
  await p.goto(origin);await p.evaluate(()=>localStorage.clear());await p.reload();
  await p.locator('.start:enabled').waitFor();
  for(let day=2;day<=7;day++){
   const btn=p.getByRole('button',{name:new RegExp('^DAY 0'+day)});await btn.waitFor();assert(await btn.isDisabled());
   assert((await btn.innerText()).includes('DAY 0'+(day-1)));
  }
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.screenshot({path:'output/playwright/day-list-new-'+(mobile?'mobile':'desktop')+'.jpg',fullPage:true});
  await p.evaluate(()=>{
   localStorage.setItem('abc.island.day01.v2',JSON.stringify({position:7,step:0,date:'2000-01-01',answers:[],spoken:{},queue:[]}));
   localStorage.setItem('abc.island.day02.v1',JSON.stringify({version:2,index:27,record:[],completedAt:'2000-01-01'}));
   localStorage.setItem('abc.island.day03.v1',JSON.stringify({version:2,index:25,record:[],completedAt:'2000-01-01'}));
   localStorage.setItem('abc.island.day04.v1',JSON.stringify({version:2,index:28,record:[],completedAt:'2000-01-01'}));
   localStorage.setItem('abc.island.day05.v1',JSON.stringify({version:2,index:34,record:[],completedAt:'2000-01-01'}));
   localStorage.setItem('abc.island.day06.v1',JSON.stringify({version:2,index:21,record:[],done:true,completedAt:'2000-01-01'}));
  });
  await p.reload();await p.locator('.start:enabled').waitFor();
  for(let day=2;day<=7;day++) assert(await p.getByRole('button',{name:new RegExp('^DAY 0'+day)}).isEnabled());
  await p.evaluate(()=>{let d=new Date();let today=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');localStorage.setItem('abc.island.day04.v1',JSON.stringify({version:2,index:28,record:[],completedAt:today}))});
  await p.reload();await p.locator('.start:enabled').waitFor();
  const day5=p.getByRole('button',{name:/^DAY 05/});assert(await day5.isDisabled());assert((await day5.innerText()).includes('내일'));
  assert.deepEqual(errors,[]);console.log(mobile?'mobile':'desktop','all days visible, prerequisite/tomorrow locks and existing progress verified');
  await p.close();
 }
}finally{await browser.close()}
