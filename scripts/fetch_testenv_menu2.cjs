const { chromium } = require('playwright');
const fs = require('fs');

const USER = 'Kangry';
const PASS = 'Dxcl@2025';
const TARGET = 'https://cs-dtr.duoxinchuanglian.com/web2/finance/RefundServiceAudit';
const CODE_FILE = 'C:/temp/code.txt';
const OUT = 'C:/temp/testenv_menu.json';

if (fs.existsSync(CODE_FILE)) fs.unlinkSync(CODE_FILE);

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(TARGET, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(2500);

  await page.fill('#username', USER);
  await page.fill('#password', PASS);

  // Find the captcha img: the img on the same row as #inputCode, to its right
  const capInfo = await page.evaluate(() => {
    const codeInput = document.querySelector('#inputCode');
    if (!codeInput) return null;
    const r = codeInput.getBoundingClientRect();
    const imgs = Array.from(document.images);
    let best = null;
    for (const im of imgs) {
      const b = im.getBoundingClientRect();
      const verticalOverlap = b.top < r.bottom && b.bottom > r.top;
      const isRight = b.left >= r.right - 10;
      if (verticalOverlap && isRight && b.width > 20 && b.height > 10) {
        if (!best || b.width < best.b.width) best = { b, src: im.src };
      }
    }
    return best ? { src: best.src.slice(0, 40), w: best.b.width, h: best.b.height } : null;
  });

  // Screenshot the captcha element by locating it again via evaluate + elementHandle
  const capHandle = await page.evaluateHandle(() => {
    const codeInput = document.querySelector('#inputCode');
    if (!codeInput) return null;
    const r = codeInput.getBoundingClientRect();
    const imgs = Array.from(document.images);
    let best = null;
    for (const im of imgs) {
      const b = im.getBoundingClientRect();
      const verticalOverlap = b.top < r.bottom && b.bottom > r.top;
      const isRight = b.left >= r.right - 10;
      if (verticalOverlap && isRight && b.width > 20 && b.height > 10) {
        if (!best || b.width < best.b.width) best = im;
      }
    }
    return best;
  });
  const capEl = capHandle.asElement();
  if (capEl) {
    try { await capEl.screenshot({ path: 'C:/temp/captcha.png' }); } catch (e) {}
  }
  // fallback: full page shot
  await page.screenshot({ path: 'C:/temp/login_page.png' });

  // Wait for me to write the code
  let code = '';
  for (let i = 0; i < 60; i++) {
    if (fs.existsSync(CODE_FILE)) { code = fs.readFileSync(CODE_FILE, 'utf8').trim(); break; }
    await page.waitForTimeout(2000);
  }
  if (!code) { console.log('NO_CODE'); await browser.close(); return; }

  await page.fill('#inputCode', code);
  // click the 确定 button
  const btn = await page.$('button:has-text("确 定")') || await page.$('button:has-text("确定")') || await page.$('input[type="submit"]');
  if (btn) await btn.click(); else await page.keyboard.press('Enter');
  await page.waitForTimeout(6000);

  const afterUrl = page.url();
  // Extract menu anchors
  const anchors = await page.$$eval('a', (els) =>
    els.map((e) => ({ text: (e.innerText || e.textContent || '').trim(), href: e.getAttribute('href') || '' }))
       .filter((a) => a.text && a.href && a.href.includes('/web2'))
  ).catch(() => []);

  // sidebar text
  const navText = await page.$$eval('nav, aside', (els) => els.map((e) => (e.innerText || '').trim())).catch(() => []);

  // Try expanding all collapsible parents to reveal submenu anchors (they are <a> anyway)
  fs.writeFileSync(OUT, JSON.stringify({ afterUrl, anchors, navText }, null, 2));
  console.log(JSON.stringify({ afterUrl, anchorCount: anchors.length, capInfo }, null, 2));
  await browser.close();
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
