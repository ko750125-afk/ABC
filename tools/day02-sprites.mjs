import sharp from "sharp";
const path="concepts/rig/day02-flow-sprites.jpg";
const {width,height}=await sharp(path).metadata();
const names=["tiger","tent","map","mat"];
for(let i=0;i<4;i++){
 const {data,info}=await sharp(path).extract({left:Math.floor(width*i/4),top:0,width:Math.floor(width/4),height}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(let j=0;j<data.length;j+=4){let g=data[j+1],other=Math.max(data[j],data[j+2]),diff=g-other;if(diff>14){data[j+3]=Math.max(0,255-(diff-14)*2.2);data[j+1]=Math.min(g,other+12)}}
 await sharp(data,{raw:info}).trim({background:"#00000000",threshold:15}).resize({width:500,height:500,fit:"contain",background:"#00000000"}).webp({quality:93,alphaQuality:100}).toFile("public/art/d2-sprite-"+names[i]+".webp");
}


