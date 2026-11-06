const { chromium } = require('playwright');
const fs = require('fs');

const USER = 'Kangry';
const PASS = 'Dxcl@2025';
const TARGET = 'https://cs-dtr.duoxinchuanglian.com/web2/finance/RefundServiceAudit';
const CODE_FILE = 'C:/temp/code.txt';
const OUT = 'C:/temp/testenv_menu_tree.json';

if (fs.existsSync(CODE_FILE)) fs.unlinkSync(CODE_FILE);
if (fs.existsSync(OUT)) fs.unlinkSync(OUT);

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto(TARGET, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('#inputCode', { state: 'visible', timeout: 40000 });

  // ---- 登录重试循环（每轮新验证码） ----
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

  // 逐层展开所有折叠的父级菜单，直到无新增
  for (let round = 0; round < 12; round++) {
    const before = await page.evaluate(() => document.querySelectorAll('.ant-menu-submenu-open, [class*="submenu-open"]').length);
    await page.evaluate(() => {
      const sels = document.querySelectorAll('.ant-menu-submenu:not(.ant-menu-submenu-open) > .ant-menu-submenu-title, [class*="submenu"]:not([class*="open"]) [class*="submenu-title"]');
      sels.forEach((t) => { try { t.click(); } catch (_) {} });
    }).catch(() => {});
    await page.waitForTimeout(1200);
    const after = await page.evaluate(() => document.querySelectorAll('.ant-menu-submenu-open, [class*="submenu-open"]').length);
    if (after <= before) {
      // 再尝试点击仍闭合的（antd 用 li.ant-menu-submenu）
      const closed = await page.evaluate(() => Array.from(document.querySelectorAll('li.ant-menu-submenu')).filter((li) => !li.classList.contains('ant-menu-submenu-open')).length);
      if (closed === 0) break;
    }
  }

  // 提取树形结构（基于 antd 菜单 DOM 递归）
  const tree = await page.evaluate(() => {
    function build(ul) {
      const items = [];
      for (const li of ul.children) {
        if (!li.matches('li')) continue;
        const titleEl = li.querySelector(':scope > .ant-menu-submenu-title');
        const linkEl = li.querySelector(':scope > a, :scope > .ant-menu-item > a');
        if (titleEl) {
          const name = (titleEl.innerText || '').trim();
          const subUl = li.querySelector(':scope > ul');
          items.push({ name, children: subUl ? build(subUl) : [] });
        } else if (linkEl || li.classList.contains('ant-menu-item')) {
          const a = linkEl || li.querySelector('a');
          items.push({ name: ((li.innerText || '')).trim(), href: a ? a.getAttribute('href') : '' });
        }
      }
      return items;
    }
    const root = document.querySelector('ul.ant-menu, aside ul, nav ul');
    return root ? build(root) : [];
  }).catch((e) => ({ error: e.message }));

  const flat = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('.ant-menu-item').forEach((el) => {
      const a = el.querySelector('a') || (el.tagName === 'A' ? el : null);
      out.push({ name: (el.innerText || '').trim(), href: a ? a.getAttribute('href') : '' });
    });
    return out;
  }).catch(() => []);

  // 侧边栏整体文本（备用）
  const navText = await page.$$eval('nav, aside', (els) => els.map((e) => (e.innerText || '').trim())).catch(() => []);

  fs.writeFileSync(OUT, JSON.stringify({ finalUrl: page.url(), tree, flat, navText }, null, 2));
  console.log('SAVED');
  await browser.close();
})().catch((e) => { console.error('FATAL', e && e.message); process.exit(1); });
