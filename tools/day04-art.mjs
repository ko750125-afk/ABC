import sharp from "sharp";
for(const [f,prefix] of [["concepts/rig/day04-flow-words.jpg","d4-"],["concepts/rig/day04-flow-quiz.jpg","d4-quiz-"]]){
 const {width,height}=await sharp(f).metadata();const dx=Math.floor(width/2),dy=Math.floor(height/2);
 for(const [i,n] of ["ink","insect","net","nest"].entries())
  await sharp(f).extract({left:dx*(i%2)+18,top:dy*Math.floor(i/2)+18,width:dx-36,height:dy-36}).webp({quality:93}).toFile("public/art/"+prefix+n+".webp");
}
