import sharp from "sharp";
const path="concepts/rig/day04-flow-sprites.jpg";
const {width,height}=await sharp(path).metadata();
const names=["ink","insect","net","nest","pin"];
for(let i=0;i<5;i++){
 const {data,info}=await sharp(path).extract({left:Math.floor(width*i/5),top:0,width:Math.floor(width/5),height}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(let j=0;j<data.length;j+=4){let g=data[j+1],other=Math.max(data[j],data[j+2]),diff=g-other;if(diff>14){data[j+3]=Math.max(0,255-(diff-14)*2.2);data[j+1]=Math.min(g,other+12)}}
 await sharp(data,{raw:info}).trim({background:"#00000000",threshold:15}).resize({width:500,height:500,fit:"contain",background:"#00000000"}).webp({quality:93,alphaQuality:100}).toFile("public/art/d4-sprite-"+names[i]+".webp");
}
