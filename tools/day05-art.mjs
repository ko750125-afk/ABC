import sharp from "sharp";
for(const [f,columns,names,prefix] of [
 ["concepts/rig/day05-flow-words.jpg",2,["dog","duck","ox","octopus"],"d5-"],
 ["concepts/rig/day05-flow-quiz.jpg",3,["dog","duck","ox","octopus","sit","pot"],"d5-quiz-"]]){
 const {width,height}=await sharp(f).metadata();const dx=Math.floor(width/columns),dy=Math.floor(height/2);
 for(const [i,n] of names.entries())
  await sharp(f).extract({left:dx*(i%columns)+18,top:dy*Math.floor(i/columns)+18,width:dx-36,height:dy-36}).webp({quality:93}).toFile("public/art/"+prefix+n+".webp");
}
