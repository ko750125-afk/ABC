import {chromium} from 'playwright';import assert from'node:assert/strict';
const b=await chromium.launch({channel:'chrome',headless:true});try{
const p=await b.newPage({viewport:{width:390,height:844}});
await p.goto('http://127.0.0.1:4317/');
await p.evaluate(()=>{localStorage.setItem('abc.island.day01.v2',JSON.stringify({position:7,step:0,date:'2000-01-01',answers:[],spoken:{},queue:[]}));localStorage.setItem('abc.island.day02.v1',JSON.stringify({version:2,index:13,record:[]}))});
await p.reload();
await p.evaluate(()=>{window.recorded=[];const old=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(im,...rest){const m=im.src?.match(/cocohead(\d)/);if(m)window.recorded.push(['pose',performance.now(),Number(m[1])]);return old.call(this,im,...rest)};new MutationObserver(()=>{const x=document.querySelector('.blend-letters .sounding');if(x)window.recorded.push(['letter',performance.now(),x.textContent])}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class']})});
await p.getByRole('button',{name:/^DAY 02/}).click();
await p.getByRole('button',{name:'다음으로'}).click({timeout:30000});
const log=await p.evaluate(()=>window.recorded);
const labels=[...new Set(log.filter(v=>v[0]==='letter').map(v=>v[2]))];
const poses=[...new Set(log.filter(v=>v[0]==='pose').map(v=>v[2]))];
assert.deepEqual(labels,['c','a','t','cat']);assert(poses.includes(0));assert(poses.includes(3));console.log('Timed cue sequence',labels.join(' → '),'mouth poses',poses.join(','));
}finally{await b.close()}
