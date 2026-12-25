import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {chromium} from "playwright-core";

const browser = await chromium.launch(process.env.CHROME_PATH ?
  {executablePath:process.env.CHROME_PATH} : {channel:"chrome"});
try {
  const page = await browser.newPage({viewport:{width:1440,height:980},reducedMotion:"reduce"});
  const errors = [];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{ if (r.url().startsWith("http")) errors.push(r.url()); });
  page.setDefaultTimeout(3000);
  await page.goto(pathToFileURL("data/normalized/race-room.html").href);
  const el = s=>page.locator(s);
  const click = s=>el(s).click();
  const text = s=>el(s).innerText();
  async function fit(name) {
    for(const width of [1440,1024,768,390,320]) {
      await page.setViewportSize({width,height:960});
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
        [...document.querySelectorAll("dialog[open]")].every(d=>d.scrollWidth<=d.clientWidth)),name+" overflow "+width);
      if ([1440,390].includes(width)) await page.screenshot({path:"data/normalized/"+name+width+".png"});
    }
    await page.setViewportSize({width:1440,height:980});
  }
  await click("#paddock");
  assert.equal(await el("#garages button").count(),10);
  assert.match(await text("#garage"),/McLaren/i);
  assert.match(await text("#garage"),/MCL39/);
  for(const width of [1440,390]) {
    await page.setViewportSize({width,height:960});
    await page.waitForFunction(()=>document.querySelector("#showCar").width>0);
    const span=await el("#showCar").evaluate(async c=>{
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
      const {width:w,height:h}=c;
      const data=c.getContext("2d").getImageData(0,0,w,h).data;
      let left=w,right=0;
      for(let i=3;i<data.length;i+=4) if(data[i]===255){
        const x=(i>>2)%w;
        left=Math.min(left,x);right=Math.max(right,x);
      }
      return (right-left)/w;
    });
    assert(span>(width<500?.8:.69) && span<.98,"full car framing at "+width+"px, got "+span);
  }
  assert(await el("#pitBay").evaluate(img=>img.src.startsWith("data:image/") && img.naturalWidth>=1200));
  await click("#expandBay");
  assert.equal(await el("#expandBay").getAttribute("aria-pressed"),"true");
  await page.keyboard.press("Escape");
  await el('#expandBay[aria-pressed="false"]').waitFor();
  assert.equal(await el("#expandBay").getAttribute("aria-pressed"),"false");
  await fit("paddock");
  await click("#expandBay");
  await el("#wideBay").screenshot({path:"data/normalized/expanded.png"});
  for(const angle of ["front","rear","side","overhead","hero"]) {
    await click('[data-angle="'+angle+'"]');
    assert.equal(await el('[data-angle="'+angle+'"]').getAttribute("aria-pressed"),"true");
    if(["front","rear"].includes(angle)) {
      const clear=await el("#showCar").evaluate(async c=>{
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
        const label=document.getElementById("designation").getBoundingClientRect();
        const bounds=c.getBoundingClientRect();
        const rows=Math.ceil((label.bottom-bounds.top)*c.height/bounds.height);
        const data=c.getContext("2d").getImageData(0,0,c.width,rows).data;
        return !data.some((channel,i)=>i%4===3 && channel===255);
      });
      assert(clear,angle+" should leave the chassis label visible");
    }
    if(angle!=="hero") await el("#showroom").screenshot({path:"data/normalized/bay-"+angle+".png"});
  }
  await click("#expandBay");
  await el('#expandBay[aria-pressed="false"]').waitFor();
  const snapshot = ()=>el("#showCar").evaluate(c=>c.toDataURL());
  const before = await snapshot();
  const box = await el("#showCar").boundingBox();
  await page.mouse.move(box.x+box.width*.4,box.y+box.height*.6);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.7,box.y+box.height*.54,{steps:8});
  await page.mouse.up();
  assert((await snapshot())!==before,"drag changes the camera");
  await click('[data-angle="overhead"]');
  assert.equal(await el('[data-angle="overhead"]').getAttribute("aria-pressed"),"true");
  await click("#turntable");
  assert.equal(await el("#turntable").getAttribute("aria-pressed"),"true");
  await click("#turntable");
  for (let i=0;i<10;i++) {
    await el("#garages button").nth(i).click();
    assert((await snapshot()).length>20000);
    assert.match(await text("#motor"),/V6/);
  }
  await click('[data-bay="ferrari"]');
  await click('[data-angle="hero"]');
  await el("#showroom").screenshot({path:"data/normalized/bay-ferrari.png"});
  assert.match(await text("#garage"),/SF-25/);
  await click("#home");
  assert(await el("#garage").isHidden());
  await click("#paddock");
  assert.match(await text("#garage"),/SF-25/);
  const codes=()=>el("#crew [data-pass]").evaluateAll(nodes=>nodes.map(n=>n.dataset.pass).sort());
  assert.deepEqual(await codes(),["HAM","LEC"]);
  const season=new Set();
  for(let i=0;i<10;i++){
    await el("#garages button").nth(i).click();
    for(const code of await codes()) season.add(code);
    assert.equal(await el("#crew svg").count(),(await codes()).length);
  }
  assert.equal(season.size,21);
  await click('[data-bay="red-bull"]');
  assert.deepEqual(await codes(),["LAW","TSU","VER"]);
  await click('[data-angle="hero"]');
  await page.screenshot({path:"data/normalized/studio-tour.png",fullPage:true});
  await el("#crew").scrollIntoViewIfNeeded();
  await fit("lineup");
  const round=n=>el("#lineup").selectOption(String(n));
  await round(2);
  assert.deepEqual(await codes(),["LAW","VER"]);
  await click('[data-pass="LAW"]');
  assert.match(await text("#driverPass"),/Lawson/i);
  assert.match(await text("#passStats"),/0 pts[\s\S]*38 pts/);
  assert.equal(await el("#passRound option").count(),2);
  assert.equal(await el("#passRound").inputValue(),"2");
  await click("#followPass");
  assert.equal(await el("#race").inputValue(),"2");
  assert.equal(await el("#driverA").inputValue(),"LAW");
  assert.equal(await el("#driverB").inputValue(),"VER");
  assert.equal(await el("#follow").getAttribute("aria-pressed"),"true");
  await click("#paddock");
  await round(3);
  assert.deepEqual(await codes(),["TSU","VER"]);
  await click('[data-bay="racing-bulls"]');
  assert.deepEqual(await codes(),["HAD","LAW"]);
  await click('[data-bay="alpine"]');
  await round(6);
  assert.deepEqual(await codes(),["DOO","GAS"]);
  await round(7);
  assert.deepEqual(await codes(),["COL","GAS"]);
  await click('[data-bay="mclaren"]');
  await click('[data-pass="NOR"]');
  assert.match(await text("#driverPass"),/British/);
  assert.match(await text("#driverPass"),/1999/);
  assert.match(await text("#driverPass"),/423/);
  await fit("pass");
  await click("#passProfile");
  assert.equal(await el("#person").inputValue(),"NOR");
  assert(await el("#recap").isVisible());
  assert.deepEqual(errors,[]);
  console.log("Paddock checks passed");
} finally { await browser.close(); }
