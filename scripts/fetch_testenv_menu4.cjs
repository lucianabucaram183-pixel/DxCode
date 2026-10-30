const { chromium } = require('playwright');
const fs = require('fs');

const USER = 'Kangry';
const PASS = 'Dxcl@2025';
const TARGET = 'https://cs-dtr.duoxinchuanglian.com/web2/finance/RefundServiceAudit';
const CODE_FILE = 'C:/temp/code.txt';
const OUT = 'C:/temp/testenv_menu.json';

if (fs.existsSync(CODE_FILE)) fs.unlinkSync(CODE_FILE);
if (fs.existsSync(OUT)) fs.unlinkSync(OUT);

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(TARGET, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('#inputCode', { state: 'visible', timeout: 40000 });

  // ---- captcha ----
  if (fs.existsSync(CODE_FILE)) fs.unlinkSync(CODE_FILE);
  await page.fill('#username', USER);
  await page.fill('#password', PASS);
  const capHandle = await page.evaluateHandle(() => {
    const codeInput = document.querySelector('#inputCode');
    if (!codeInput) return null;
    const r = codeInput.getBoundingClientRect();
    let best = null;
    for (const im of Array.from(document.images)) {
      const b = im.getBoundingClientRect();
      const vOverlap = b.top < r.bottom && b.bottom > r.top;
      const isRight = b.left >= r.right - 10;
      if (vOverlap && isRight && b.width > 20 && b.height > 10) {
        if (!best || b.width < best.getBoundingClientRect().width) best = im;
      }
    }
    return best;
  });
  const capEl = capHandle.asElement();
  if (capEl) { try { await capEl.screenshot({ path: 'C:/temp/captcha.png' }); } catch (_) {} }

  let code = '';
  for (let i = 0; i < 480; i++) {
    if (fs.existsSync(CODE_FILE)) {
      const t = fs.readFileSync(CODE_FILE, 'utf8').trim();
      if (t) { code = t; break; }
    }
    await page.waitForTimeout(1000);
  }
  if (!code) { console.log('NO_CODE'); await browser.close(); return; }
  await page.locator('#inputCode').fill(code, { timeout: 8000 });
  const btn = await page.$('button:has-text("确定")') || await page.$('button:has-text("确 定")');
  if (btn) await btn.click({ timeout: 8000 }).catch(() => {}); else await page.keyboard.press('Enter');

  // ---- success detection: captcha input disappears or URL leaves login ----
  let loggedIn = false;
  for (let i = 0; i < 30; i++) {
    const gone = await page.locator('#inputCode').count().then(c => c === 0).catch(() => true);
    const vis = gone ? false : await page.locator('#inputCode').isVisible().catch(() => false);
    if (!vis) { loggedIn = true; break; }
    if (!page.url().includes('/user/login')) { loggedIn = true; break; }
    await page.waitForTimeout(1000);
  }
  console.log('LOGGED_IN=' + loggedIn + ' URL=' + page.url());
  if (!loggedIn) { console.log('LOGIN_FAILED'); await browser.close(); return; }

  await page.waitForTimeout(4000);
  await page.goto(TARGET, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(5000);

  // expand all submenu titles so children render
  await page.evaluate(() => {
    const titles = document.querySelectorAll('.ant-menu-submenu-title');
    titles.forEach((t) => { try { t.click(); } catch (_) {} });
  }).catch(() => {});
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    document.querySelectorAll('.ant-menu-submenu-title').forEach((t) => { try { t.click(); } catch (_) {} });
  }).catch(() => {});
  await page.waitForTimeout(2500);

  const anchors = await page.$$eval('a', (els) =>
    els.map((e) => ({ text: (e.innerText || e.textContent || '').trim(), href: e.getAttribute('href') || '' }))
       .filter((a) => a.text && a.href && a.href.includes('/web2'))
  ).catch(() => []);

  const menuTexts = await page.evaluate(() => {
    const sel = '.ant-menu-item, .ant-menu-submenu-title, [class*="menu-item"], [class*="MenuItem"]';
    return Array.from(document.querySelectorAll(sel)).map((e) => (e.innerText || e.textContent || '').trim()).filter(Boolean);
  }).catch(() => []);

  const navText = await page.$$eval('nav, aside', (els) => els.map((e) => (e.innerText || '').trim())).catch(() => []);

  fs.writeFileSync(OUT, JSON.stringify({ finalUrl: page.url(), anchors, menuTexts, navText }, null, 2));
  console.log(JSON.stringify({ finalUrl: page.url(), anchorCount: anchors.length, menuTextCount: menuTexts.length }, null, 2));
  await browser.close();
})().catch((e) => { console.error('FATAL', e && e.message); process.exit(1); });
