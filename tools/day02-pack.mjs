import sharp from "sharp";
const names=["tiger","tent","map","mat"];
for(const [source,prefix] of [["concepts/rig/day02-flow-objects.jpg","d2-"],["concepts/rig/day02-flow-quiz.jpg","d2-quiz-"]]){
 const {width,height}=await sharp(source).metadata();
 for(let i=0;i<4;i++)await sharp(source).extract({left:Math.floor(i%2*width/2),top:Math.floor(Math.floor(i/2)*height/2),width:Math.floor(width/2),height:Math.floor(height/2)}).webp({quality:93}).toFile("public/art/"+prefix+names[i]+".webp");
}
