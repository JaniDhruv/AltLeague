import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {chromium} from "playwright-core";

const browser=await chromium.launch(process.env.CHROME_PATH?
  {executablePath:process.env.CHROME_PATH}:{channel:"chrome"});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  await page.goto(pathToFileURL("data/normalized/race-room.html").href);
  await page.locator("#enterGP").click();
  const stats=await page.evaluate(async()=>{
    const canvas=document.querySelector("#gpTrack"),c=canvas.getContext("2d");
    const s=grandPrix.qualifying();
    const driver=driverView(canvas),fill=c.fill,draw=c.drawImage;
    const counts=[],gaps=[],signs=[],js=[];
    let paints=0,cars=0;
    c.fill=function(...args){paints++;return fill.apply(this,args);};
    c.drawImage=function(...args){
      if(args.length===5 && args[0].width===640)cars++;
      return draw.apply(this,args);
    };
    const text=c.fillText;
    c.fillText=function(label,...args){
      if([50,100,150].includes(label))signs.push(label);
      return text.call(this,label,...args);
    };
    let last;
    for(let i=0;i<55;i++){
      const now=await new Promise(requestAnimationFrame);
      if(i>4)gaps.push(now-last);
      last=now;
      paints=0;
      s.player.distance=i*.68;
      s.player.speed=41;
      const start=performance.now();
      driver(s,false);
      js.push(performance.now()-start);
      counts.push(paints);
    }
    const rival=grandPrix.grid().cars[0];
    s.cars.push(rival);
    for(let gap=5;gap<225;gap+=2){
      rival.distance=s.player.distance+gap;rival.lane=0;
      driver(s,false);
    }
    const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];
    return {fills:median(counts),js:median(js),median:median(gaps),p95:gaps[47],signs:[...new Set(signs)],cars};
  });
  console.log(stats);
  await page.screenshot({path:"data/normalized/visor-sample.png"});
  assert(stats.fills<1800,"Too many canvas fills on the starting straight");
  assert.equal(stats.cars,110,"A rival disappeared between projected road sections");
  assert.deepEqual(stats.signs.sort((a,b)=>a-b),[50,100,150]);
}finally{await browser.close();}
