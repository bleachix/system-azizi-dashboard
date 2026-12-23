// Optional real browser acceptance test. npm install --no-save playwright; npx playwright install chromium.
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'azizi-browser-'));
const token='a'.repeat(40);
const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0',AZIZI_HOST:'127.0.0.1',AZIZI_DATA_DIR:dir,AZIZI_TOKEN:token,AZIZI_APPLE_TOKEN:'b'.repeat(40)},stdio:['ignore','pipe','pipe']});
let browser;
try{
 const base=await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('server timeout')),5000);child.stdout.on('data',d=>{const m=String(d).match(/http:\/\/127\.0\.0\.1:\d+/);if(m){clearTimeout(timeout);resolve(m[0])}});child.on('exit',c=>{clearTimeout(timeout);reject(Error('server exit '+c))})});
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true});
 const errors=[];page.on('pageerror',err=>errors.push(err.message));page.on('dialog',d=>d.accept());
 await page.goto(base);await page.locator('#quickTitle').fill('Testquest <script>');await page.locator('#quickCapture button').click();
 await page.locator('.quest-title').filter({hasText:'Testquest <script>'}).waitFor();
 await page.locator('a[href="#tasks"]').click();await page.getByRole('button',{name:'Bearbeiten'}).click();await page.locator('#f-xp').fill('100');await page.locator('#f-apple').check();await page.getByRole('button',{name:'Speichern',exact:true}).click();
 await page.getByRole('button',{name:'Quest abschließen'}).click();await page.getByRole('button',{name:'Erledigt',exact:true}).click();await page.locator('.quest.done').waitFor();
 await page.locator('a[href="#finance"]').click();await page.getByRole('button',{name:'＋ Schuld'}).click();await page.locator('#f-title').fill('Testschuld');await page.locator('#f-balance').fill('1000');await page.locator('#f-original').fill('1000');await page.locator('#f-rate').fill('12');await page.locator('#f-payment').fill('100');await page.getByRole('button',{name:'Speichern',exact:true}).click();
 await page.getByRole('button',{name:'＋ Zahlung'}).click();await page.locator('#f-amount').fill('100');await page.locator('#f-interest').fill('10');await page.getByRole('button',{name:'Speichern',exact:true}).click();assert.ok((await page.locator('#view').innerText()).includes('910,00'));
 await page.locator('a[href="#settings"]').click();await page.getByRole('button',{name:'Gerät verbinden'}).click();await page.locator('#f-token').fill(token);await page.getByRole('button',{name:'Speichern',exact:true}).click();await page.getByText('Gerät verbunden – Anmeldung bleibt bis zu 30 Tage bestehen.').waitFor();await page.getByRole('button',{name:'Jetzt synchronisieren'}).click();await page.getByText('Synchronisierung erfolgreich.').waitFor();
 await page.getByRole('button',{name:'Zartrosa Auswählen'}).click();assert.equal(await page.locator('html').getAttribute('data-theme'),'rose');
 await page.reload();await page.locator('html[data-theme="rose"]').waitFor();await page.locator('a[href="#home"]').click();await page.getByRole('heading',{name:'Übersicht'}).waitFor();
 for(const width of [320,390,1440]){await page.setViewportSize({width,height:900});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'horizontal overflow at '+width)}
 assert.deepEqual(errors,[]);console.log('PASS: capture, edit, XP, debt, payment, persistence, sync, responsive widths and JS errors');
}finally{await browser?.close();child.kill();await new Promise(r=>child.once('exit',r));await fs.rm(dir,{recursive:true,force:true})}
