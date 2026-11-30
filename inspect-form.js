const http = require('http');
const { spawn } = require('child_process');
const path = require('path');

const ROOT  = 'C:\\projects\\AI-Commute-Cost-Optimizer';
const MARGA = path.join(ROOT, 'marga-source');
const wait  = ms => new Promise(r => setTimeout(r, ms));

function pollPort(port) {
  return new Promise((resolve, reject) => {
    let tries = 0;
    const t = () => {
      const req = http.get({ hostname: '127.0.0.1', port, path: '/' }, () => { req.destroy(); resolve(); });
      req.on('error', () => { req.destroy(); if (++tries > 90) return reject(new Error('timeout')); setTimeout(t, 1000); });
      req.setTimeout(800, () => { req.destroy(); });
    };
    setTimeout(t, 1000);
  });
}

async function main() {
  const puppeteer = require(path.join(ROOT, 'node_modules', 'puppeteer'));

  const api  = spawn('npx', ['json-server', 'db.json', '--port', '4001'], { cwd: ROOT,  shell: true, stdio: 'pipe' });
  const vite = spawn('npx', ['vite', '--port', '5174'],                   { cwd: MARGA, shell: true, stdio: 'pipe' });
  vite.stdout.on('data', d => process.stdout.write('[vite] ' + d));

  await Promise.all([pollPort(4001), pollPort(5174)]);
  console.log('Servers ready');
  await wait(3000);

  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/manage', { waitUntil: 'networkidle0' });
  await wait(1500);

  // click Add Route
  const btns = await page.$$('button');
  for (const b of btns) {
    const t = await b.evaluate(e => e.innerText);
    if (/add route/i.test(t)) { await b.click(); break; }
  }
  await wait(1500);

  // print all input fields
  const fields = await page.evaluate(() =>
    [...document.querySelectorAll('input, select, textarea')].map(el => ({
      tag: el.tagName, id: el.id, name: el.name, type: el.type, placeholder: el.placeholder, value: el.value,
    }))
  );
  console.log('\n=== FORM FIELDS ===');
  console.log(JSON.stringify(fields, null, 2));

  await browser.close();
  api.kill('SIGTERM');
  vite.kill('SIGTERM');
}

main().catch(e => { console.error('ERROR:', e.message); process.exit(1); });
