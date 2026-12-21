import sharp from 'sharp';
for(const [file,names] of [
 ["concepts/rig/day06-flow.jpg",["d6-shop","d6-ball","d6-apple","d6-banana"]],
 ["concepts/rig/day07-flow.jpg",["d7-path","d7-cap","d7-cat","d7-map"]]]){
 const {width,height}=await sharp(file).metadata();const dx=Math.floor(width/2),dy=Math.floor(height/2);
 for(const [i,n] of names.entries()) await sharp(file).extract({left:dx*(i%2)+18,top:dy*Math.floor(i/2)+18,width:dx-36,height:dy-36}).webp({quality:92}).toFile("public/art/"+n+".webp");
}
