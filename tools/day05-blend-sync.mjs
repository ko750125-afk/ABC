import {chromium} from "playwright";import assert from "node:assert/strict";
const b=await chromium.launch({channel:"chrome",headless:true});
try{
 for(const [index,word] of [[19,"mat"],[22,"sit"],[25,"pot"]]){
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  await p.goto("http://127.0.0.1:4317/");
  await p.evaluate((index)=>{
   localStorage.setItem("abc.island.day01.v2",JSON.stringify({position:7,step:0,date:"2000-01-01",answers:[],spoken:{},queue:[]}));
   localStorage.setItem("abc.island.day04.v1",JSON.stringify({version:2,index:28,record:[],completedAt:"2000-01-01"}));
   localStorage.setItem("abc.island.day05.v1",JSON.stringify({version:2,index,record:[]}));
  },index);
  await p.reload();
  await p.evaluate(()=>{
   window.recorded=[];let f=CanvasRenderingContext2D.prototype.drawImage;
   CanvasRenderingContext2D.prototype.drawImage=function(im,...args){let m=im.src?.match(/cocohead(\d)/);if(m)window.recorded.push(["pose",+m[1]]);return f.call(this,im,...args)};
   new MutationObserver(()=>{let a=document.querySelector(".blend-letters .sounding");if(a)window.recorded.push(["letter",a.textContent])}).observe(document.body,{subtree:true,attributes:true,attributeFilter:["class"]});
  });
  await p.getByRole("button",{name:/^DAY 05/}).click();
  await p.getByRole("button",{name:"다음으로"}).click({timeout:45000});
  const log=await p.evaluate(()=>window.recorded),order=[...new Set(log.filter(x=>x[0]==="letter").map(x=>x[1]))],poses=[...new Set(log.filter(x=>x[0]==="pose").map(x=>x[1]))];
  assert.deepEqual(order,[...word,word]);assert(poses.some(v=>v>0&&v<6));assert.deepEqual(errors,[]);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log(word,order.join(" -> "), "mouth",poses.join(","));await p.close();
 }
}finally{await b.close()}
