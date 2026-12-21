import {chromium} from 'playwright';import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'chrome',headless:true});try{
 const p=await b.newPage();await p.goto('http://127.0.0.1:4317/');
 await p.evaluate(()=>{
  const d=new Date(),today=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');
  localStorage.setItem('abc.island.day01.v2',JSON.stringify({position:7,step:0,date:'2000-01-01',answers:[],spoken:{},queue:[]}));
  localStorage.setItem('abc.island.day04.v1',JSON.stringify({index:28,done:true,completedAt:'2000-01-01'}));
  localStorage.setItem('abc.island.day05.v1',JSON.stringify({index:34,done:true,completedAt:today,record:[]}));
  localStorage.setItem('abc.island.day06.v1',JSON.stringify({index:21,done:true,completedAt:today,record:[]}));
 });
 await p.reload();await p.locator('.start:enabled').waitFor();
 assert(await p.getByRole('button',{name:/^DAY 06/}).isDisabled());assert(await p.getByRole('button',{name:/^DAY 07/}).isDisabled());
 await p.evaluate(()=>{
  localStorage.setItem('abc.island.day05.v1',JSON.stringify({index:34,record:[]}));
  localStorage.setItem('abc.island.day06.v1',JSON.stringify({index:21,record:[]}));
 });await p.reload();await p.locator('.start:enabled').waitFor();
 assert(await p.getByRole('button',{name:/^DAY 06/}).isEnabled());assert(await p.getByRole('button',{name:/^DAY 07/}).isEnabled());
 await p.getByRole('button',{name:/^DAY 05/}).click();await p.getByRole('button',{name:'다시 하기'}).click();await p.getByRole('button',{name:'모험 홈'}).click();assert(await p.getByRole('button',{name:/^DAY 06/}).isEnabled());
 const d5=await p.evaluate(()=>JSON.parse(localStorage.getItem('abc.island.day05.v1')));assert(d5.done);assert(!d5.completedAt);
 await p.getByRole('button',{name:/^DAY 06/}).click();await p.getByRole('button',{name:'다시 하기'}).click();await p.getByRole('button',{name:'모험 홈'}).click();assert(await p.getByRole('button',{name:/^DAY 07/}).isEnabled());
 const d6=await p.evaluate(()=>JSON.parse(localStorage.getItem('abc.island.day06.v1')));assert(d6.done);assert(!d6.completedAt);
 console.log('DAY06/07 today locks, legacy access, replay completion preserved');
}finally{await b.close()}
