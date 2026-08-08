'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

function browserExecutable() {
  const candidates = [
    process.env.PLAYWRIGHT_BROWSER_EXECUTABLE,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ].filter(Boolean);
  return candidates.find(candidate => fs.existsSync(candidate));
}

async function main() {
  const configPath = path.resolve(process.argv[2]);
  const reportPath = path.resolve(process.argv[3]);
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const entryPath = path.resolve(path.dirname(configPath), config.entry || 'deck.html');
  const executablePath = browserExecutable();
  const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const consoleErrors = [];
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('pageerror', error => consoleErrors.push(error.message));
  await page.goto(pathToFileURL(entryPath).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts && document.fonts.ready);

  const result = await page.evaluate(() => {
    const pages = [...document.querySelectorAll('.page')];
    const ids = new Map();
    const duplicates = [];
    const missingStableIds = [];
    const overflow = [];
    const images = [];
    const pageInfo = [];
    for (const page of pages) {
      const pageId = page.getAttribute('data-page') || page.id || '(missing)';
      const rect = page.getBoundingClientRect();
      pageInfo.push({ id: pageId, width: rect.width, height: rect.height });
      for (const element of page.querySelectorAll('[id],[data-id],[data-page]')) {
        const id = element.id || element.getAttribute('data-id') || element.getAttribute('data-page');
        if (ids.has(id)) duplicates.push({ id, firstPage: ids.get(id), page: pageId }); else ids.set(id, pageId);
      }
      for (const element of page.querySelectorAll('img,object,svg,h1,h2,h3,h4,h5,h6,p,figure,table')) {
        if (!element.id && !element.getAttribute('data-id') && !element.getAttribute('data-id-paragraph-style')) {
          missingStableIds.push({ page: pageId, tag: element.tagName.toLowerCase(), text: (element.textContent || '').trim().slice(0, 50) });
        }
      }
      for (const element of page.querySelectorAll('*')) {
        const style = getComputedStyle(element);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        if (element.scrollWidth > element.clientWidth + 2 || element.scrollHeight > element.clientHeight + 2) {
          overflow.push({ page: pageId, target: element.id || element.getAttribute('data-id') || element.tagName.toLowerCase(), client: [element.clientWidth, element.clientHeight], scroll: [element.scrollWidth, element.scrollHeight] });
        }
      }
      for (const image of page.querySelectorAll('img')) {
        images.push({ page: pageId, src: image.currentSrc || image.src, loaded: image.complete && image.naturalWidth > 0, width: image.naturalWidth, height: image.naturalHeight, fit: getComputedStyle(image).objectFit });
      }
    }
    return { pageInfo, duplicates, missingStableIds, overflow, images };
  });
  await browser.close();

  const expected = Array.isArray(config.pages) ? config.pages.length : 0;
  const dimensions = new Set(result.pageInfo.map(item => `${item.width}x${item.height}`));
  const errors = [];
  const warnings = [];
  if (result.pageInfo.length !== expected) errors.push(`Page count mismatch: config=${expected}, html=${result.pageInfo.length}`);
  if (dimensions.size > 1) errors.push('Pages do not share one size.');
  if (result.duplicates.length) errors.push(`Duplicate stable IDs: ${result.duplicates.length}`);
  const missingImages = result.images.filter(image => !image.loaded);
  if (missingImages.length) errors.push(`Images failed to load: ${missingImages.length}`);
  if (result.overflow.length) warnings.push(`Potential visible overflow: ${result.overflow.length}`);
  if (result.missingStableIds.length) warnings.push(`Important elements without a stable ID: ${result.missingStableIds.length}`);
  if (consoleErrors.length) warnings.push(`Browser console errors: ${consoleErrors.length}`);

  const report = { ok: errors.length === 0, package: configPath, entry: entryPath, pageCount: result.pageInfo.length, pageSize: result.pageInfo[0] || null, errors, warnings, details: { ...result, consoleErrors } };
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  process.stdout.write(JSON.stringify(report));
  if (!report.ok) process.exitCode = 2;
}

main().catch(error => { process.stderr.write(error.stack || String(error)); process.exit(1); });
