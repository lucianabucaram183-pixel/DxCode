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
  await page.waitForSelector('#inputCode', { state: 'visible', timeout: 30000 });

  for (let attempt = 1; attempt <= 3; attempt++) {
    // 每轮开始清空旧验证码文件，避免误用上一轮的码
    if (fs.existsSync(CODE_FILE)) fs.unlinkSync(CODE_FILE);

    // dismiss any modal/mask
    await page.evaluate(() => {
      document.querySelectorAll('.ant-modal-close, .ant-modal-wrap').forEach((e) => { try { e.click(); } catch (_) {} });
    }).catch(() => {});

    await page.fill('#username', USER);
    await page.fill('#password', PASS);

    // captcha img = same row as #inputCode, to the right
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

    // wait for code file (fast poll, long window ~8min)
    let code = '';
    for (let i = 0; i < 480; i++) {
      if (fs.existsSync(CODE_FILE)) { code = fs.readFileSync(CODE_FILE, 'utf8').trim(); break; }
      await page.waitForTimeout(1000);
    }
    if (!code) { console.log('NO_CODE'); break; }

    const visible = await page.locator('#inputCode').isVisible().catch(() => false);
    if (!visible) { await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(2000); continue; }
    await page.locator('#inputCode').fill(code, { timeout: 5000 });

    const btn = await page.$('button:has-text("确定")') || await page.$('button:has-text("确 定")');
    if (btn) await btn.click({ timeout: 5000 }).catch(() => {}); else await page.keyboard.press('Enter');
    await page.waitForTimeout(6000);

    const url = page.url();
    if (!url.includes('/user/login')) {
      // logged in — extract menu
      const anchors = await page.$$eval('a', (els) =>
        els.map((e) => ({ text: (e.innerText || e.textContent || '').trim(), href: e.getAttribute('href') || '' }))
           .filter((a) => a.text && a.href && a.href.includes('/web2'))
      ).catch(() => []);
      const navText = await page.$$eval('nav, aside', (els) => els.map((e) => (e.innerText || '').trim())).catch(() => []);
      fs.writeFileSync(OUT, JSON.stringify({ afterUrl: url, anchors, navText }, null, 2));
      console.log(JSON.stringify({ ok: true, afterUrl: url, anchorCount: anchors.length }, null, 2));
      await browser.close();
      return;
    }
    // login failed — new captcha needed
    fs.unlinkSync(CODE_FILE);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#inputCode', { state: 'visible', timeout: 30000 });
    console.log('RETRY_' + attempt);
  }
  console.log('GAVE_UP');
  await browser.close();
})().catch((e) => { console.error('FATAL', e && e.message); process.exit(1); });
