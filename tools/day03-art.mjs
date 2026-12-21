import sharp from "sharp";
for(const [file,prefix,box] of [["concepts/rig/day03-flow-words.jpg","d3-",null],["concepts/rig/day03-flow-quiz.jpg","d3-quiz-",[.25,.05,.5,.9]]]){
 const {width,height}=await sharp(file).metadata();
 const [left,top,w,h]=box?[Math.round(width*box[0]),Math.round(height*box[1]),Math.floor(width*box[2]),Math.floor(height*box[3])]:[0,0,width,height];
 for(const [i,n] of ['sun','sock','pig','pan'].entries()){
  const dx=Math.floor(w/2),dy=Math.floor(h/2);
  await sharp(file).extract({left:left+dx*(i%2)+8,top:top+dy*Math.floor(i/2)+8,width:dx-16,height:dy-16}).webp({quality:93}).toFile('public/art/'+prefix+n+'.webp');
 }}
