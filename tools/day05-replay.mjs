import {chromium} from "playwright";import assert from "node:assert/strict";
const b=await chromium.launch({channel:"chrome",headless:true});
try{
 const p=await b.newPage();await p.goto("http://127.0.0.1:4317/");
 await p.evaluate(()=>{
 localStorage.setItem("abc.island.day01.v2",JSON.stringify({position:7,step:0,date:"2000-01-01",answers:[],spoken:{},queue:[]}));
 localStorage.setItem("abc.island.day03.v1",JSON.stringify({index:25,completedAt:"2000-01-01"}));
 localStorage.setItem("abc.island.day04.v1",JSON.stringify({index:28,record:[],completedAt:"2000-01-01"}));
 });
 await p.reload();await p.getByRole("button",{name:/^DAY 04/}).click();await p.getByRole("button",{name:"다시 하기"}).click();
 await p.getByRole("button",{name:"모험 홈"}).click();assert(await p.getByRole("button",{name:/^DAY 05/}).isEnabled());
 let data=await p.evaluate(()=>JSON.parse(localStorage.getItem("abc.island.day04.v1")));
 assert.equal(data.index,0);assert.equal(data.done,true);assert.equal(data.completedAt,"2000-01-01");
 await p.evaluate(()=>localStorage.setItem("abc.island.day04.v1",JSON.stringify({index:28,record:[]})));await p.reload();
 await p.getByRole("button",{name:/^DAY 04/}).click();await p.getByRole("button",{name:"다시 하기"}).click();await p.getByRole("button",{name:"모험 홈"}).click();
 assert(await p.getByRole("button",{name:/^DAY 05/}).isEnabled());
 data=await p.evaluate(()=>JSON.parse(localStorage.getItem("abc.island.day04.v1")));assert.equal(data.done,true);assert(!data.completedAt);
 console.log("Completed DAY04 replay retains DAY05 access, including legacy records");
}finally{await b.close()}
