/**
 * screenshot-automation.js  — v4 (final)
 * Uses exact field IDs discovered by inspect-form.js
 */

const { spawn }  = require("child_process");
const path       = require("path");
const fs         = require("fs");
const http       = require("http");

const ROOT      = path.resolve(__dirname);
const MARGA     = path.join(ROOT, "marga-source");
const SHOTS_DIR = path.join(ROOT, "assignment-deliverables", "screenshots");

if (!fs.existsSync(SHOTS_DIR)) fs.mkdirSync(SHOTS_DIR, { recursive: true });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function waitForPort(port, maxSec = 90) {
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + maxSec * 1000;
    const tryOnce = () => {
      if (Date.now() > deadline) return reject(new Error(`Port ${port} never opened`));
      const req = http.get({ hostname: "127.0.0.1", port, path: "/" }, () => { req.destroy(); resolve(); });
      req.on("error", () => { req.destroy(); setTimeout(tryOnce, 1000); });
      req.setTimeout(800, () => { req.destroy(); setTimeout(tryOnce, 1000); });
    };
    setTimeout(tryOnce, 1000);
  });
}

function launch(cmd, args, cwd, tag) {
  const proc = spawn(cmd, args, { cwd, shell: true, stdio: "pipe" });
  proc.stdout.on("data", (d) => process.stdout.write(`[${tag}] ${d}`));
  proc.stderr.on("data", (d) => process.stdout.write(`[${tag}] ${d}`));
  return proc;
}

async function main() {
  const puppeteer = require(path.join(ROOT, "node_modules", "puppeteer"));

  console.log("▶  Starting JSON Server…");
  const api  = launch("npx", ["json-server", "db.json", "--port", "4000"], ROOT,  "api");
  console.log("▶  Starting Vite…");
  const vite = launch("npx", ["vite", "--port", "5173"], MARGA, "vite");

  const cleanup = () => { try { api.kill();  } catch {} try { vite.kill(); } catch {} };
  process.on("exit",   cleanup);
  process.on("SIGINT", () => { cleanup(); process.exit(0); });

  console.log("⏳  Waiting for servers…");
  await Promise.all([waitForPort(4000), waitForPort(5173)]);
  console.log("✅  Both servers ready!\n");
  await wait(3000);

  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu"],
    defaultViewport: { width: 1440, height: 900 },
  });
  const page = await browser.newPage();
  page.setDefaultTimeout(20000);

  const BASE = "http://localhost:5173";
  let idx = 0;

  async function shot(name, label) {
    const filename = `${String(idx++).padStart(2, "0")}-${name}.png`;
    await page.screenshot({ path: path.join(SHOTS_DIR, filename) });
    console.log(`📸  ${label}  →  ${filename}`);
  }

  // fill a text/number input by id
  async function fill(id, text) {
    const sel = `input#${id}`;
    await page.waitForSelector(sel, { visible: true });
    await page.evaluate((s) => { const el = document.querySelector(s); if(el) el.value = ""; }, sel);
    await page.click(sel, { clickCount: 3 });
    await page.type(sel, String(text), { delay: 30 });
  }

  // click a button by text match
  async function clickBtn(text) {
    const btns = await page.$$("button");
    for (const b of btns) {
      const t = await b.evaluate(e => e.innerText || e.textContent || "");
      if (new RegExp(text, "i").test(t.trim())) { await b.click(); return; }
    }
    throw new Error(`Button '${text}' not found`);
  }

  // ════════════════════════════════════════════════════
  // HOME
  // ════════════════════════════════════════════════════
  await page.goto(`${BASE}/`, { waitUntil: "networkidle0" });
  await wait(2500);
  await shot("home-page", "HOME – landing page");

  // ════════════════════════════════════════════════════
  // MANAGE  (/manage) — Routes CRUD
  // ════════════════════════════════════════════════════
  await page.goto(`${BASE}/manage`, { waitUntil: "networkidle0" });
  await wait(2000);

  // 1. READ
  await shot("read-routes", "READ – all routes listed from JSON Server");

  // 2. SEARCH
  await page.type('input[placeholder*="Search"]', "metro");
  await wait(900);
  await shot("search-filter", "SEARCH – filtered by 'metro'");
  // clear
  await page.evaluate(() => {
    const el = document.querySelector('input[placeholder*="Search"]');
    if (el) el.value = "";
  });
  await page.click('input[placeholder*="Search"]');
  await page.keyboard.press("Backspace");
  await wait(500);

  // 3. OPEN ADD FORM
  await clickBtn("Add Route");
  await wait(1200);
  await shot("create-form-open", "CREATE – add route form opened");

  // 4. FILL FORM — using IDs from inspection: origin, destination, cost, duration
  await fill("origin",      "Marathahalli");
  await fill("destination", "Sarjapur Road");
  await fill("cost",        "22");
  await fill("duration",    "13");

  // mode radio — click bike radio via evaluate (avoids $$ issue)
  await page.evaluate(() => {
    const radios = [...document.querySelectorAll('input[type="radio"]')];
    const bike = radios.find(r => r.value === "bike");
    if (bike) { bike.click(); bike.dispatchEvent(new Event("change", { bubbles: true })); }
  });
  await wait(400);

  await shot("create-form-filled", "CREATE – form filled in");

  // 5. SUBMIT
  await page.click('button[type="submit"]');
  await wait(2000);
  await shot("create-success", "CREATE – new route added to list");

  // 6. UPDATE – click first edit button
  const editBtns = await page.$$('button[aria-label="Edit route"]');
  if (editBtns.length) {
    await editBtns[0].click();
    await wait(1200);
    await shot("update-form-open", "UPDATE – edit form pre-filled");
    await fill("cost", "150");
    await wait(300);
    await page.click('button[type="submit"]');
    await wait(1800);
    await shot("update-success", "UPDATE – route cost updated in list");
  }

  // 7. DELETE – remove last item
  const delBtns = await page.$$('button[aria-label="Delete route"]');
  if (delBtns.length) {
    page.once("dialog", async (d) => { await d.accept(); });
    await delBtns[delBtns.length - 1].click();
    await wait(1800);
    await shot("delete-success", "DELETE – route removed from list");
  }

  // ════════════════════════════════════════════════════
  // JOURNEY  (/journey) — Journeys CRUD
  // ════════════════════════════════════════════════════
  await page.goto(`${BASE}/journey`, { waitUntil: "networkidle0" });
  await wait(2000);

  // 8. READ
  await shot("read-journeys", "READ – all journeys listed");

  // 9. SEARCH
  await page.type('input[placeholder*="Search"]', "daily");
  await wait(900);
  await shot("search-journeys", "SEARCH – journeys filtered by 'daily'");
  await page.evaluate(() => {
    const el = document.querySelector('input[placeholder*="Search"]');
    if (el) el.value = "";
  });
  await page.click('input[placeholder*="Search"]');
  await page.keyboard.press("Backspace");
  await wait(500);

  // 10. ADD JOURNEY
  await clickBtn("Add Journey");
  await wait(1200);

  await fill("name",  "Evening Gym Run");
  await fill("from",  "HSR Layout");
  await fill("to",    "Koramangala");
  await fill("notes", "Avoid 6-8 PM traffic");
  await fill("estimatedMonthlyCost", "400");

  // preference radio = balanced
  await page.evaluate(() => {
    const r = [...document.querySelectorAll('input[type="radio"]')].find(i => i.value === "balanced");
    if (r) { r.click(); r.dispatchEvent(new Event("change", { bubbles: true })); }
  });
  await wait(200);

  // savedMode radio = bike (last radio with value bike)
  await page.evaluate(() => {
    const all = [...document.querySelectorAll('input[type="radio"]')].filter(i => i.value === "bike");
    const r = all[all.length - 1];
    if (r) { r.click(); r.dispatchEvent(new Event("change", { bubbles: true })); }
  });
  await wait(200);

  // frequency select = daily (Radix)
  try {
    const combos = await page.$$('button[role="combobox"]');
    if (combos.length) {
      await combos[0].click();
      await wait(600);
      const opts = await page.$$('[role="option"]');
      for (const o of opts) {
        const t = await o.evaluate(e => (e.textContent || "").trim());
        if (/^daily$/i.test(t)) { await o.click(); break; }
      }
    }
  } catch {}
  await wait(400);

  await shot("create-journey-filled", "CREATE – journey form filled");
  await page.click('button[type="submit"]');
  await wait(2000);
  await shot("create-journey-success", "CREATE – new journey added to list");

  // 11. UPDATE journey
  const ejBtns = await page.$$('button[aria-label="Edit journey"]');
  if (ejBtns.length) {
    await ejBtns[0].click();
    await wait(1200);
    await shot("update-journey-form", "UPDATE – journey edit form");
    await fill("estimatedMonthlyCost", "550");
    await page.click('button[type="submit"]');
    await wait(1800);
    await shot("update-journey-success", "UPDATE – journey updated");
  }

  // 12. DELETE journey
  const djBtns = await page.$$('button[aria-label="Delete journey"]');
  if (djBtns.length) {
    page.once("dialog", async (d) => { await d.accept(); });
    await djBtns[djBtns.length - 1].click();
    await wait(1800);
    await shot("delete-journey-success", "DELETE – journey removed");
  }

  // ── done ─────────────────────────────────────────────────────────────────
  await browser.close();
  cleanup();

  console.log("\n🎉  All screenshots saved!");
  console.log("📁  " + SHOTS_DIR + "\n");
  const files = fs.readdirSync(SHOTS_DIR).sort();
  files.forEach(f => console.log(`   ✅  ${f}`));
  console.log(`\nTotal: ${files.length} screenshots`);
}

main().catch((err) => {
  console.error("\n❌  Error:", err.message);
  process.exit(1);
});
