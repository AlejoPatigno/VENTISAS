const chromium = require('@sparticuz/chromium');
const puppeteer = require('puppeteer-core');
const ejs = require('ejs');
const path = require('path');
const fs = require('fs');

async function generatePDF(reporteData) {
  const templatePath = path.join(__dirname, '../templates/reporte.ejs');
  const templateHtml = fs.readFileSync(templatePath, 'utf8');
  const html = ejs.render(templateHtml, reporteData);

  const browser = await puppeteer.launch({
    args: chromium.args,
    defaultViewport: chromium.defaultViewport,
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || await chromium.executablePath(),
    headless: chromium.headless
  });

  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'networkidle0' });

  const pdfBuffer = await page.pdf({
    format: 'Letter',
    margin: { top: '10px', right: '10px', bottom: '10px', left: '10px' },
    printBackground: true
  });

  await browser.close();
  return pdfBuffer;
}

module.exports = { generatePDF };
