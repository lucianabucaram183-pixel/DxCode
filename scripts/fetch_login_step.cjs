const { chromium } = require('playwright');
const fs = require('fs');

const USER = 'Kangry';
const PASS = 'Dxcl@2025';
const LOGIN = 'https://cs-dtr.duoxinchuanglian.com/web2/user/login?redirect=%2Ffinance%2FRefundServiceAudit';

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(LOGIN, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(2500);

  await page.fill('#username', USER);
  await page.fill('#password', PASS);

  // Locate captcha image
  const captchaImg = await page.$('img');
  let captchaSrc = '';
  if (captchaImg) {
    captchaSrc = await captchaImg.getAttribute('src');
    try { await captchaImg.screenshot({ path: 'C:/temp/captcha.png' }); } catch (e) {}
  }
  // Also full page screenshot for context
  await page.screenshot({ path: 'C:/temp/login_page.png', fullPage: false });

  // Save session (cookies) so captcha session is preserved
  await context.storageState({ path: 'C:/temp/auth_state.json' });

  console.log(JSON.stringify({ captchaSrc: captchaSrc ? captchaSrc.slice(0, 120) : '', saved: true }, null, 2));
  await browser.close();
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
