// Icons are painted at a fixed sprite resolution, using the same cabinet, players
// and coach's clipboard as the recruitment and clubhouse screens.
import {badge,capsuleMachine,portrait,sprite} from "./art.js";

const ink="#193238",paper="#f9edcb",wood="#c88750",sky="#a7d4cb",gold="#f4bb61";
const scenes={
  positionDraw:["#91bacc","#7094ac"],upgradeDraw:["#dbaca2","#b77d74"],prospectCamp:["#bdc998","#8d9c71"],
  draw:["#d1b080","#ab8056"],filterDraw:["#c6a6c2","#997993"],primeDraw:["#d8b573","#b39052"],
  rookieDraw:["#aaca99","#80a079"],growth:["#dfb675","#bf8e57"],teamPractice:["#e0b475","#bd905e"],
  heal:["#abccc0","#80aa9e"],recover:["#a5c8c2","#7da8a3"],tactics:["#a9bfbd","#829f9e"]
};
const frames=new Map();
function stamp(ctx,draw,x,y,w,h){
  const canvas=document.createElement("canvas");draw(canvas);ctx.drawImage(canvas,x,y,w,h);
}
export function paintReward(canvas,choice,category="general"){
  canvas.width=100;canvas.height=56;
  const c=canvas.getContext("2d");
  c.imageSmoothingEnabled=false;
  const key=choice==="growth"?choice+"/"+category:choice;
  if(frames.has(key)){c.drawImage(frames.get(key),0,0);return;}
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const poly=(points,color)=>{
    c.fillStyle=color;c.beginPath();
    points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();
  };
  const edge=(x,y,w,h,color)=>{rect(x,y,w,h,ink);rect(x+2,y+2,w-4,h-4,color);};
  const [wall,floor]=scenes[choice];
  rect(0,0,100,56,wall);rect(0,38,100,18,floor);rect(0,37,100,1,paper);
  for(let x=-10;x<110;x+=26)rect(x,47,18,1,wall);
  const shadow=(x,w)=>{rect(x,50,w,2,floor);rect(x+3,51,w-6,2,ink);};
  const capsule=(x,y,scale,color)=>{
    c.save();c.translate(x,y);c.scale(scale,scale);
    const shell=[[-8,-12],[8,-12],[8,-10],[11,-10],[11,-7],[13,-7],[13,7],[11,7],[11,10],[8,10],[8,12],[-8,12],[-8,10],[-11,10],[-11,7],[-13,7],[-13,-7],[-11,-7],[-11,-10],[-8,-10]];
    poly(shell,ink);
    poly([[-7,-10],[7,-10],[7,-8],[10,-8],[10,-5],[11,-5],[11,0],[-11,0],[-11,-5],[-9,-5],[-9,-8],[-7,-8]],color);
    poly([[-11,2],[11,2],[11,5],[9,5],[9,8],[6,8],[6,10],[-6,10],[-6,8],[-9,8],[-9,5],[-11,5]],paper);
    rect(-11,0,22,2,ink);rect(-6,-8,5,2,"#fff1d1");rect(-8,-6,3,3,"#fff1d1");rect(0,7,7,2,"#c6ab84");
    c.restore();
  };
  const person=(x,y,w,h,seed,color)=>stamp(c,cv=>portrait(cv,seed,color),x,y,w,h);
  const cone=(x,y)=>{poly([[x,y],[x+3,y],[x+7,y+10],[x-4,y+10]],ink);poly([[x+1,y+2],[x+2,y+2],[x+5,y+9],[x-2,y+9]],"#d77640");rect(x-4,y+10,12,2,ink);rect(x,y+6,4,2,paper);};
  if(choice==="draw"){
    shadow(22,56);stamp(c,cv=>capsuleMachine(cv,true),19,0,47,54);capsule(71,43,.72,"#db8850");
  }else if(choice.endsWith("Draw")){
    const color={filterDraw:"#9f78ae",primeDraw:"#dc994b",rookieDraw:"#76a869",positionDraw:"#5289a8",upgradeDraw:"#bc6755"}[choice];
    shadow(22,56);capsule(45,28,1.75,color);
    if(choice==="positionDraw"){
      edge(59,2,26,20,paper);rect(63,10,18,2,wood);rect(71,5,2,13,wood);
      for(const [x,y] of [[63,5],[76,5],[70,10],[63,15],[77,15]])rect(x,y,3,3,ink);
    }else if(choice==="upgradeDraw"){
      poly([[59,13],[69,2],[79,13],[73,13],[73,22],[65,22],[65,13]],ink);
      poly([[64,11],[69,6],[74,11],[71,11],[71,19],[67,19],[67,11]],gold);
    }else if(choice==="primeDraw"){
      poly([[58,15],[58,4],[63,8],[68,2],[72,8],[78,4],[76,16]],ink);
      poly([[60,13],[60,8],[64,11],[68,6],[72,11],[75,9],[74,13]],gold);
    }else if(choice==="rookieDraw"){
      rect(67,6,2,11,ink);poly([[68,9],[69,4],[77,3],[76,8],[71,11]],ink);
      rect(71,6,4,2,"#87b871");poly([[67,11],[62,10],[60,5],[65,6],[68,9]],"#3f795b");
    }else{
      edge(60,3,20,14,"#d1b7cc");rect(63,6,7,2,ink);rect(73,6,4,2,ink);rect(67,10,10,2,ink);rect(64,9,2,4,ink);
    }
  }else if(choice==="growth"){
    if(category==="shooting" || category==="scoring"){
      edge(66,5,23,16,paper);edge(72,10,10,7,wall);rect(67,17,15,3,"#a94730");
      rect(69,20,2,4,paper);rect(74,20,2,6,paper);rect(79,20,2,4,paper);
      if(category==="shooting"){
        sprite(c,33,46,"practice","#267262",0,1.2,"shoot");
        for(const [x,y] of [[42,19],[47,15],[53,12]])rect(x,y,2,2,paper);
        edge(58,8,8,7,"#ce8143");rect(61,9,1,5,ink);
      }else{
        sprite(c,59,38,"practice","#267262",1,1.15,"dunk");
        edge(62,12,7,7,"#ce8143");rect(65,14,1,3,ink);
      }
      cone(42,39);
    }else if(category==="physical"){
      shadow(17,67);edge(17,26,66,7,paper);
      for(const x of [23,64]){edge(x,14,13,31,ink);rect(x+2,17,3,25,sky);rect(x+7,17,3,25,"#537979");}
      for(const x of [17,77]){edge(x,19,7,21,"#507475");rect(x+2,22,2,14,sky);}
    }else if(category==="playmaking"){
      sprite(c,26,45,"pass-left","#267262",0,1.15,"pass");sprite(c,74,45,"pass-right","#267262",0,1.15,"pass",-1);
      for(const x of [37,43,56])rect(x,25,3,2,paper);
      poly([[61,22],[66,26],[61,30]],ink);
      edge(48,22,7,7,"#dc8245");rect(51,24,1,3,ink);
    }else if(category==="defense"){
      rect(9,47,82,2,paper);cone(17,36);cone(82,36);
      sprite(c,39,45,"guard","#267262",1,1.2,"defend");
      sprite(c,63,45,"handler","#aa653d",0,1.1,"dribble",-1);
      edge(53,31,7,7,"#dc8245");
    }else{
      sprite(c,27,47,"practice","#267262",0,1.2);edge(42,8,39,36,paper);
      for(const [x,h] of [[49,7],[58,14],[67,22]])rect(x,36-h,6,h,"#307463");
      rect(47,36,27,2,ink);
    }
  }else if(choice==="prospectCamp"){
    sprite(c,31,47,"camp-rookie","#267262",0,1.15);cone(47,37);
    edge(55,7,31,30,paper);rect(59,29,22,2,ink);
    for(const [x,h] of [[60,5],[67,10],[74,17]])rect(x,28-h,5,h,"#327a54");
  }else if(choice==="teamPractice"){
    rect(5,49,90,1,paper);person(15,8,31,32,"line-A","#aa653d");person(49,7,32,32,"line-B","#286c65");
    person(31,16,37,36,"line-C","#356d83");cone(76,38);
  }else if(choice==="tactics"){
    shadow(29,43);stamp(c,cv=>badge(cv,"career"),24,-3,53,57);
    rect(76,15,4,27,ink);rect(77,16,2,21,gold);rect(77,40,2,3,paper);
  }else if(choice==="heal"){
    shadow(21,55);edge(39,12,22,12,wood);edge(24,20,51,28,paper);rect(26,39,47,7,"#d9c59e");
    rect(27,23,45,2,"#fffae1");rect(46,25,7,16,"#ac4c3c");rect(41,30,17,6,"#ac4c3c");
    rect(29,35,3,10,wood);rect(67,35,3,10,wood);
  }else{
    shadow(19,61);edge(22,35,38,11,paper);rect(24,39,31,2,"#87a9a4");
    edge(28,27,36,10,paper);rect(31,30,28,2,"#87a9a4");
    edge(65,11,10,6,paper);edge(62,16,16,31,sky);rect(64,26,12,10,"#3c7886");
    rect(65,18,3,6,paper);rect(67,30,6,2,paper);
  }
  const frame=document.createElement("canvas");frame.width=100;frame.height=56;
  frame.getContext("2d").drawImage(canvas,0,0);frames.set(key,frame);
}
