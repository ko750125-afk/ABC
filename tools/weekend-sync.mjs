import{chromium}from'playwright';import assert from'node:assert/strict';
const b=await chromium.launch({channel:'chrome',headless:true});try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:4317/');
 async function seed(day,index){await p.evaluate(([day,index])=>{
  localStorage.setItem('abc.island.day01.v2',JSON.stringify({position:7,step:0,date:'2000-01-01',answers:[],spoken:{},queue:[]}));
  localStorage.setItem('abc.island.day05.v1',JSON.stringify({index:34,record:[],completedAt:'2000-01-01'}));
  localStorage.setItem('abc.island.day06.v1',JSON.stringify({index:21,record:[],done:true,completedAt:'2000-01-01'}));
  localStorage.setItem('abc.island.day0'+day+'.v1',JSON.stringify({index,record:[]}));
 },[day,index]);await p.reload();await p.locator('.start:enabled').waitFor();
 await p.evaluate(()=>{window.logs=[];const f=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(im,...args){const m=im.src?.match(/(cocohead\d|lumihead\d|ball\.webp)/);if(m)window.logs.push(['image',m[1]]);return f.call(this,im,...args)};
  const rotate=CanvasRenderingContext2D.prototype.rotate;CanvasRenderingContext2D.prototype.rotate=function(a){window.logs.push(['rotation',Math.round(a*100)]);return rotate.call(this,a)};
  new MutationObserver(()=>{const n=document.querySelector('.blend-letters .sounding');if(n)window.logs.push(['letter',n.textContent])}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class']});
 });
 await p.getByRole('button',{name:new RegExp('^DAY 0'+day)}).click();
 }
 await seed(6,1);await p.getByRole('button',{name:'다음 모험'}).click({timeout:90000});let log=await p.evaluate(()=>window.logs);
 let img=[...new Set(log.filter(x=>x[0]==='image').map(x=>x[1]))];assert(img.includes('ball.webp'));assert(img.filter(x=>/^cocohead/.test(x)).length>1);assert(img.filter(x=>/^lumihead/.test(x)).length>1);assert(new Set(log.filter(x=>x[0]==='rotation').map(x=>x[1])).size>10);
 console.log('DAY06 scene: voices, mouth poses, moving objects',img.join(','));
 await seed(7,13);await p.getByRole('button',{name:'다음으로'}).click({timeout:60000});log=await p.evaluate(()=>window.logs);
 const order=[...new Set(log.filter(x=>x[0]==='letter').map(x=>x[1]))];assert.deepEqual(order,['c','a','p','cap']);img=[...new Set(log.filter(x=>x[0]==='image').map(x=>x[1]))];assert(img.filter(x=>/^cocohead/.test(x)).length>1);
 assert.deepEqual(errors,[]);console.log('DAY07 cap phonics order',order.join(' -> '),'mouth',img.filter(x=>/^cocohead/.test(x)).join(','));
}finally{await b.close()}
