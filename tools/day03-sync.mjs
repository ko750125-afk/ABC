import {chromium}from'playwright';import assert from'node:assert/strict';
const b=await chromium.launch({channel:'chrome',headless:true});try{
 for(const index of [2,7]){
  const p=await b.newPage({viewport:{width:1280,height:800}});
  await p.goto('http://127.0.0.1:4317/');
  await p.evaluate(idx=>{localStorage.setItem('abc.island.day01.v2',JSON.stringify({position:7,step:0,date:'2000-01-01',answers:[],spoken:{},queue:[]}));localStorage.setItem('abc.island.day02.v1',JSON.stringify({version:2,index:27,record:[]}));localStorage.setItem('abc.island.day03.v1',JSON.stringify({index:idx,record:[]}));window.poses=[];let o=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(im,...args){let m=im.src?.match(/cocohead(\d)/);if(m)window.poses.push(Number(m[1]));return o.call(this,im,...args)}},index);
  await p.reload();
  await p.evaluate(()=>{window.poses=[];let o=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(im,...args){let m=im.src?.match(/cocohead(\d)/);if(m)window.poses.push(Number(m[1]));return o.call(this,im,...args)}});
  await p.getByRole('button',{name:/^DAY 03/}).click();
  await p.getByRole('button',{name:'다음 모험'}).click({timeout:70000});
  const poses=await p.evaluate(()=>[...new Set(window.poses)]);assert(poses.includes(0));assert(poses.some(x=>x>0&&x<6));console.log('scene',index,'poses',poses);
  await p.close()
 }
}finally{await b.close()}
