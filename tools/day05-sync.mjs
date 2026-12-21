import {chromium} from "playwright";import assert from "node:assert/strict";
const b=await chromium.launch({channel:"chrome",headless:true});
try {
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 let errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto("http://127.0.0.1:4317/");
 await p.evaluate(()=>{
 localStorage.setItem("abc.island.day01.v2",JSON.stringify({position:7,step:0,date:"2000-01-01",answers:[],spoken:{},queue:[]}));
 localStorage.setItem("abc.island.day04.v1",JSON.stringify({version:2,index:28,record:[],completedAt:"2000-01-01"}));
 localStorage.setItem("abc.island.day05.v1",JSON.stringify({version:2,index:1,record:[]}));
 });
 await p.reload();
 await p.evaluate(()=>{
 window.drawlog=[];const old=CanvasRenderingContext2D.prototype.drawImage;
 CanvasRenderingContext2D.prototype.drawImage=function(im,...args){let n=im.src?.match(/(cocohead\d|lumihead\d|d5-sprite-(?:dog|duck))/);if(n)window.drawlog.push(n[1]);return old.call(this,im,...args)};
 });
 await p.getByRole("button",{name:/^DAY 05/}).click();
 await p.getByRole("button",{name:"다음 모험"}).waitFor();
 await p.waitForFunction(()=>!document.querySelector("button.primary")?.disabled,null,{timeout:70000});
 const log=await p.evaluate(()=>[...new Set(window.drawlog)]);
 assert(log.includes("d5-sprite-dog"));assert(log.includes("d5-sprite-duck"));
 assert(log.filter(v=>/^cocohead/.test(v)).length>1);assert(log.filter(v=>/^lumihead/.test(v)).length>1);
 assert.deepEqual(errors,[]);console.log("Day05 speech scene sprite and changing speaker mouth poses:",log.join(", "));
} finally {await b.close()}
