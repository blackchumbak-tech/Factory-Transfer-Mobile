// Needs Node.js and Playwright: npm install playwright, then npx playwright install chromium
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),ROOT=path.join(__dirname,'..')+path.sep;
exports.open=async(w=390,h=844,theme='light',inn=true)=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:w,height:h},colorScheme:theme});const p=await c.newPage();p.errs=[];
p.on('pageerror',e=>p.errs.push('ERR '+e.message));p.on('console',m=>{if(m.type()=='error')p.errs.push('CON '+m.text().slice(0,300))});
await p.route('**/*',r=>{const u=r.request().url();if(u.startsWith('http://mob/')){const f=ROOT+(u.slice(11).split('#')[0]||'index.html');return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:204,body:''});}return u.includes('googleapis')||u.includes('gstatic')?r.continue():r.abort()});
await p.goto('http://mob/index.html');await p.waitForSelector('.phone');if(inn)await p.evaluate(()=>enterAs('loader'));return{b,p}};
