const { chromium } = require('playwright');
const fs = require('fs');

const USER = 'Kangry';
const PASS = 'Dxcl@2025';
const TARGET = 'https://cs-dtr.duoxinchuanglian.com/web2/finance/RefundServiceAudit';
const OUT = 'C:/temp/testenv_menu.json';

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const diag = {};
  try {
    await page.goto(TARGET, { waitUntil: 'domcontentloaded', timeout: 60000 });
  } catch (e) {
    diag.gotoError = e.message;
  }
  await page.waitForTimeout(4000);
  diag.afterGotoUrl = page.url();
  diag.title = await page.title().catch(() => '');

  // Detect login form
  const inputs = await page.$$eval('input', (els) =>
    els.map((e) => ({ type: e.type, name: e.name, id: e.id, placeholder: e.placeholder, autocomplete: e.autocomplete }))
  ).catch(() => []);
  diag.inputs = inputs;

  // Try to fill login
  const filled = {};
  try {
    // common selectors
    const userSel = ['input[name="username"]', 'input[name="account"]', 'input[type="text"]', '#username', 'input[autocomplete="username"]'];
    const passSel = ['input[name="password"]', 'input[type="password"]', '#password'];
    let uEl = null, pEl = null;
    for (const s of userSel) { const el = await page.$(s); if (el) { uEl = el; break; } }
    for (const s of passSel) { const el = await page.$(s); if (el) { pEl = el; break; } }
    if (uEl && pEl) {
      await uEl.fill(USER);
      await pEl.fill(PASS);
      filled.user = true; filled.pass = true;
      // click submit
      const btn = await page.$('button[type="submit"]') || await page.$('input[type="submit"]') || await page.$('button');
      if (btn) { await btn.click(); filled.clicked = true; }
    }
  } catch (e) {
    diag.loginError = e.message;
  }
  diag.filled = filled;
  await page.waitForTimeout(5000);
  diag.afterLoginUrl = page.url();

  // Extract menu anchors
  const anchors = await page.$$eval('a', (els) =>
    els
      .map((e) => ({ text: (e.innerText || e.textContent || '').trim(), href: e.getAttribute('href') || '' }))
      .filter((a) => a.href && a.href.includes('/web2'))
  ).catch(() => []);
  diag.anchorCount = anchors.length;

  // Also capture sidebar/nav visible text
  const navText = await page.$$eval('nav, aside', (els) =>
    els.map((e) => (e.innerText || '').trim())
  ).catch(() => []);
  diag.navTextCount = navText.length;

  const result = {
    diag,
    anchors,
    navText,
  };
  fs.mkdirSync('C:/temp', { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(result, null, 2));
  console.log(JSON.stringify({ afterLoginUrl: diag.afterLoginUrl, anchorCount: anchors.length, navTextCount: navText.length, inputs }, null, 2));
  await browser.close();
})().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
