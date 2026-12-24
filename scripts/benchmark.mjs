import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import os from 'node:os';

const browser = await chromium.launch(process.env.CHROME_PATH
  ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'});
try {
  const page = await browser.newPage({viewport:{width:1280,height:800}});
  const url=pathToFileURL('data/normalized/altleague.html').href;
  const samples={open:[],single:[],season:[]};
  for(let i=0;i<=20;i++){
    await page.goto(url);
    const observation=await page.evaluate(()=>{
      const get=id=>document.getElementById(id);
      function time(action){
        const start=performance.now();
        action();
        document.body.getBoundingClientRect();
        return performance.now()-start;
      }
      if(get("run").disabled || get("body").rows.length!==20) throw Error("Demo unavailable");
      document.body.getBoundingClientRect();
      const open=performance.now();
      get("ack").click();
      const single=time(()=>get("run").click());
      if(!get("metrics").textContent.includes("435")) throw Error("Single scenario failed");
      get("seasonMode").click();
      get("templates").open=true;
      get("presetAck").click();
      document.body.getBoundingClientRect();
      const season=time(()=>get("presetForm").requestSubmit());
      if(get("seasonBody").rows.length!==21 || !get("seasonBody").textContent.includes("435"))
        throw Error("Preset failed");
      return {open,single,season};
    });
    if(i) for(const key of Object.keys(samples)) samples[key].push(observation[key]);
  }
  console.log(JSON.stringify({samples,chrome:browser.version(),node:process.version,
    platform:os.platform()+" "+os.release(),cpu:os.cpus()[0].model,ramBytes:os.totalmem()}));
} finally {
  await browser.close();
}
