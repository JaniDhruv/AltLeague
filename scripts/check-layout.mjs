// Optional release check. Uses installed Chrome and the pinned Playwright driver.
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const browser = await chromium.launch(process.env.CHROME_PATH
  ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(3000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const url = pathToFileURL('data/normalized/altleague.html').href;
  const press = key => page.keyboard.press(key);
  async function tabTo(selector) {
    for (let i=0; i<35; i++) {
      await press('Tab');
      if (await page.locator(selector).evaluate(el=>el===document.activeElement)) {
        assert.ok(await page.locator(selector).evaluate(el=>getComputedStyle(el).outlineStyle!=='none'));
        return;
      }
    }
    assert.fail('Unreachable by Tab: '+selector);
  }
  async function checkTable(name) {
    const table=page.locator('table:visible');
    const width=page.viewportSize().width;
    const issues=await table.evaluate(t=>{
      const issues=[];
      if(document.documentElement.scrollWidth>innerWidth+1) issues.push('page overflow');
      const headers=Array.from(t.tHead.rows[0].cells,c=>c.textContent);
      if(new Set(headers).size!==headers.length) issues.push('ambiguous column names');
      if(!t.caption.textContent || !t.tBodies[0].rows.length) issues.push('empty table');
      if(t.parentElement.tabIndex!==0) issues.push('table cannot receive focus');
      if([...t.tBodies[0].rows].some(r=>r.cells[0].scope!=='row')) issues.push('missing row labels');
      return issues;
    });
    for(const issue of issues) errors.push(width+' '+name+' '+issue);
  }
  for(const width of [320,390,768,1024,1440]) {
    await page.setViewportSize({width,height:820});
    await page.goto(url);
    await tabTo('#ack');
    await press('Space');
    await tabTo('#run');
    await press('Enter');
    assert.match(await page.locator('#metrics').innerText(),/435/);
    await checkTable('race');
    await tabTo('[data-view="drivers"]');
    await press('Enter');
    await checkTable('drivers');
    await tabTo('#singlePanel .scroll');
    await press('ArrowRight');
    if(width<=390) {
      await page.waitForFunction(()=>document.activeElement.scrollLeft>0,null,{timeout:1000})
        .catch(()=>errors.push(width+' keyboard table scroll failed'));
    }
    await page.goto(url);
    await tabTo('#seasonMode');
    await press('Enter');
    await tabTo('#templates summary');
    await press('Space');
    await tabTo('#presetAck');
    await press('Space');
    await tabTo('#presetForm button');
    await press('Enter');
    assert.match(await page.locator('#seasonCaption').innerText(),/Drivers/);
    if(!await page.locator('#seasonPanel .results').evaluate(el=>el.contains(document.activeElement)))
      errors.push(width+' focus lost after preset');
    for(const view of ['session','drivers','teams','timeline','ceilings']){
      await page.locator('[data-season="'+view+'"]').click();
      await checkTable(view);
    }
    await tabTo('#ceilingType');
    await press('ArrowDown');
    assert.equal(await page.locator('#seasonBody tr').count(),10);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: 320, 390, 768, 1024 and 1440 px, keyboard, focus, tables and scrolling.');
} finally {
  await browser.close();
}
