const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const puppeteer = require('puppeteer-core');

const chrome = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const pageUrl = pathToFileURL(path.join(__dirname, '../../frontend/index.html')).href;

test('login and registration remain reachable on a narrow mobile screen', { skip: !fs.existsSync(chrome) }, async (t) => {
  const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setViewport({ width: 320, height: 568 });
  await page.setRequestInterception(true);
  page.on('request', (request) => request.url().startsWith('file:') || request.url().startsWith('data:') ? request.continue() : request.abort());
  await page.goto(pageUrl, { waitUntil: 'load' });
  await page.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important; }' });
  const login = await page.$eval('#loginCard', (element) => {
    const rect = element.getBoundingClientRect();
    return { left: rect.left, right: rect.right };
  });
  assert.ok(login.left >= 0 && login.right <= 320, `login overflows viewport: ${JSON.stringify(login)}`);

  await page.click('#loginCard .auth-footer a');
  await page.$eval('#authContainer', (element) => { element.scrollTop = element.scrollHeight; });
  const registerButton = await page.$eval('#registerForm button', (element) => {
    const rect = element.getBoundingClientRect();
    return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
  });
  assert.ok(registerButton.left >= 0 && registerButton.right <= 320 && registerButton.top >= 0 && registerButton.bottom <= 568,
    `registration button is unreachable: ${JSON.stringify(registerButton)}`);
});

test('report fields stack on narrow screens but remain side by side on desktop', { skip: !fs.existsSync(chrome) }, async (t) => {
  const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on('request', (request) => request.url().startsWith('file:') || request.url().startsWith('data:') ? request.continue() : request.abort());
  await page.setViewport({ width: 320, height: 568 });
  await page.goto(pageUrl, { waitUntil: 'load' });
  await page.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important; }' });
  await page.evaluate(() => { document.querySelector('#authContainer').style.display = 'none'; document.querySelector('#mainApp').style.display = 'flex'; });
  const positions = () => page.$$eval('#step1 .grid-2:first-child .form-group', (elements) => elements.map((element) => {
    const rect = element.getBoundingClientRect();
    return { left: rect.left, top: rect.top, right: rect.right };
  }));
  const mobile = await positions();
  assert.ok(Math.abs(mobile[0].left - mobile[1].left) < 1 && mobile[1].top > mobile[0].top && mobile[0].right <= 320,
    `mobile fields do not stack inside viewport: ${JSON.stringify(mobile)}`);
  await page.setViewport({ width: 1200, height: 800 });
  const desktop = await positions();
  assert.ok(desktop[1].left > desktop[0].left, `desktop fields are not side by side: ${JSON.stringify(desktop)}`);
});

test('all report steps and their controls fit on a narrow screen', { skip: !fs.existsSync(chrome) }, async (t) => {
  const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setViewport({ width: 320, height: 568 });
  await page.setRequestInterception(true);
  page.on('request', (request) => request.url().startsWith('file:') || request.url().startsWith('data:') ? request.continue() : request.abort());
  await page.goto(pageUrl, { waitUntil: 'load' });
  await page.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important; }' });
  await page.evaluate(() => { document.querySelector('#authContainer').style.display = 'none'; document.querySelector('#mainApp').style.display = 'flex'; });
  for (let step = 1; step <= 4; step++) {
    const metrics = await page.evaluate(() => {
      const controls = [...document.querySelectorAll('#formControls button')].filter((button) => getComputedStyle(button).display !== 'none' && getComputedStyle(button).visibility !== 'hidden');
      return { width: document.documentElement.scrollWidth, right: Math.max(...controls.map((button) => button.getBoundingClientRect().right)) };
    });
    assert.ok(metrics.width <= 320 && metrics.right <= 320, `step ${step} overflows: ${JSON.stringify(metrics)}`);
    if (step < 4) {
      await page.evaluate(() => {
        for (const field of document.querySelectorAll('.step.active [required]')) {
          field.value = field.tagName === 'SELECT' ? field.options[1].value : 'test';
        }
      });
      await page.click('#btnNext');
      assert.equal(await page.$eval('.step.active', (element) => element.id), `step${step + 1}`);
    }
  }
});
