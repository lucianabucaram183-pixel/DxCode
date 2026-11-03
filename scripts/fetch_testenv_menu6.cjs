const { chromium } = require('playwright');
const fs = require('fs');

const USER = 'Kangry';
const PASS = 'Dxcl@2025';
const TARGET = 'https://cs-dtr.duoxinchuanglian.com/web2/finance/RefundServiceAudit';
const CODE_FILE = 'C:/temp/code.txt';
const OUT = 'C:/temp/testenv_menu_tree.json';
const CAP_DIR = 'C:/temp/captures';

if (fs.existsSync(CODE_FILE)) fs.unlinkSync(CODE_FILE);
if (fs.existsSync(OUT)) fs.unlinkSync(OUT);

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

  // 捕获所有 JSON 响应（找菜单接口）
  const captures = [];
  let capIdx = 0;
  fs.rmSync(CAP_DIR, { recursive: true, force: true });
  fs.mkdirSync(CAP_DIR, { recursive: true });
  page.on('response', async (resp) => {
    try {
      const ct = (resp.headers()['content-type'] || '');
      if (!ct.includes('json')) return;
      const url = resp.url();
      if (/\.(js|css|png|jpg|svg)(\?|$)/.test(url)) return;
      const body = await resp.text();
      if (!body || body.length > 800000) return;
      if (!/menu|permission|router|route|菜单/i.test(body)) {
        if (!/name.*path|title/i.test(body)) return;
      }
      const f = `${CAP_DIR}/cap_${String(capIdx++).padStart(3, '0')}.json`;
      fs.writeFileSync(f, 'URL: ' + url + '\n\n' + body);
      captures.push({ url, file: f, len: body.length });
    } catch (_) {}
  });

  // ---- 登录（最多 4 轮重试） ----
  await page.goto(TARGET, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('#inputCode', { state: 'visible', timeout: 40000 });
  let loggedIn = false;
  for (let attempt = 1; attempt <= 4 && !loggedIn; attempt++) {
    if (attempt > 1) {
      await page.goto(TARGET, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
      await page.waitForSelector('#inputCode', { state: 'visible', timeout: 40000 });
    }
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
    if (!code) { console.log('NO_CODE_A' + attempt); continue; }
    await page.locator('#inputCode').fill(code, { timeout: 8000 });
    const btn = await page.$('button:has-text("确定")') || await page.$('button:has-text("确 定")');
    if (btn) await btn.click({ timeout: 8000 }).catch(() => {}); else await page.keyboard.press('Enter');

    for (let i = 0; i < 25; i++) {
      const vis = await page.locator('#inputCode').isVisible().catch(() => false);
      if (!vis) { loggedIn = true; break; }
      if (!page.url().includes('/user/login')) { loggedIn = true; break; }
      await page.waitForTimeout(1000);
    }
    console.log('ATTEMPT' + attempt + ' LOGGED_IN=' + loggedIn);
  }
  if (!loggedIn) { console.log('LOGIN_FAILED'); await browser.close(); return; }
  await page.waitForTimeout(4000);

  // ---- 展开侧边栏所有可点击的父级（通用选择器，多轮） ----
  for (let round = 0; round < 10; round++) {
    const n = await page.evaluate(() => {
      let clicked = 0;
      const sels = [
        'aside li', 'nav li', 'aside .submenu', 'aside [class*="sub"]', 'nav [class*="sub"]',
        'aside [class*="menu"] li', 'nav [class*="menu"] li',
      ];
      const seen = new Set();
      for (const sel of sels) {
        document.querySelectorAll(sel).forEach((el) => {
          if (seen.has(el)) return;
          seen.add(el);
          // 只点击看起来是父级的（内部还有 ul / 子列表）
          const hasSub = el.querySelector('ul, [class*="sub"], [class*="child"]');
          const txt = (el.innerText || '').trim();
          if (hasSub && txt && txt.length < 30) { try { el.click(); clicked++; } catch (_) {} }
        });
      }
      return clicked;
    }).catch(() => 0);
    await page.waitForTimeout(1000);
    if (n === 0) break;
  }

  const tree = await page.evaluate(() => {
    function build(ul) {
      const items = [];
      for (const li of ul.children) {
        if (li.tagName !== 'LI' && !(li.querySelector('a') && li.children.length <= 2)) continue;
        const a = li.querySelector('a');
        const subUl = li.querySelector('ul');
        const name = ((li.querySelector('span, p, div') || li).innerText || '').trim().split('\n')[0];
        if (subUl) items.push({ name, children: build(subUl) });
        else items.push({ name, href: a ? a.getAttribute('href') : '' });
      }
      return items;
    }
    const root = document.querySelector('aside ul, nav ul');
    return root ? build(root) : [];
  }).catch((e) => ({ error: e.message }));

  const navText = await page.$$eval('nav, aside', (els) => els.map((e) => (e.innerText || '').trim())).catch(() => []);

  fs.writeFileSync(OUT, JSON.stringify({ finalUrl: page.url(), tree, navText, captures }, null, 2));
  console.log('SAVED captures=' + captures.length);
  await browser.close();
})().catch((e) => { console.error('FATAL', e && e.message); process.exit(1); });
