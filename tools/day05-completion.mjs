import {chromium} from "playwright";import assert from "node:assert/strict";
const b=await chromium.launch({channel:"chrome",headless:true});try{
 const p=await b.newPage();await p.goto("http://127.0.0.1:4317/");
 await p.evaluate(()=>{
 localStorage.setItem("abc.island.day01.v2",JSON.stringify({position:7,step:0,date:"2000-01-01",answers:[],spoken:{},queue:[]}));
 localStorage.setItem("abc.island.day03.v1",JSON.stringify({index:25,completedAt:"2000-01-01"}));
 localStorage.setItem("abc.island.day04.v1",JSON.stringify({version:2,index:27,record:[]}));
 });
 await p.reload();await p.getByRole("button",{name:/^DAY 04/}).click();
 await p.getByRole("button",{name:"다음 모험"}).click({timeout:60000});
 await p.getByText("DAY 04 모험 완료!").waitFor();
 const result=await p.evaluate(()=>{const d=new Date();return {data:JSON.parse(localStorage.getItem("abc.island.day04.v1")),today:[d.getFullYear(),d.getMonth()+1,d.getDate()].join("-")}});
 assert.equal(result.data.completedAt,result.today);assert.equal(result.data.done,true);
 await p.getByRole("button",{name:"모험 홈"}).first().click();assert(await p.getByRole("button",{name:/^DAY 05/}).isDisabled());
 console.log("Real DAY04 completion saves today's date and unlocks DAY05 tomorrow");
}finally{await b.close()}
