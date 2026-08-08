'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL, fileURLToPath } = require('node:url');
const PptxGenJS = require('pptxgenjs');
const { chromium } = require('playwright');
const { containBox } = require('./image-geometry.cjs');

const [configArg, outputArg, reportArg] = process.argv.slice(2);

function browserExecutable() {
  const candidates = [
    process.env.PLAYWRIGHT_BROWSER_EXECUTABLE,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ].filter(Boolean);
  return candidates.find(candidate => fs.existsSync(candidate));
}

function color(value, fallback = '000000') {
  const match = String(value || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i);
  if (!match) return { hex: fallback, transparency: 100 };
  const hex = [match[1], match[2], match[3]].map(v => Number(v).toString(16).padStart(2, '0')).join('').toUpperCase();
  return { hex, transparency: Math.round((1 - Number(match[4] ?? 1)) * 100) };
}

function safeName(value, fallback) {
  return String(value || fallback).replace(/[\x00-\x1f]/g, ' ').slice(0, 120);
}

function fontFaceFor(family, text) {
  const faces = String(family || 'Arial').split(',').map(face => face.replace(/["']/g, '').trim()).filter(Boolean);
  if (/[\u3400-\u9fff]/.test(text)) {
    return faces.find(face => /Microsoft YaHei|微软雅黑/i.test(face)) || 'Microsoft YaHei';
  }
  return faces[0] || 'Arial';
}

function imageSource(src) {
  if (src.startsWith('data:')) return { data: src };
  if (src.startsWith('file:')) return { path: fileURLToPath(src) };
  if (/^https?:/i.test(src)) return null;
  return { path: src };
}

async function main() {
  const configPath = path.resolve(configArg);
  const outputPath = path.resolve(outputArg);
  const reportPath = path.resolve(reportArg);
  const root = path.dirname(configPath);
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const entryPath = path.resolve(root, config.entry || 'deck.html');
  if (!fs.existsSync(entryPath)) throw new Error(`Assembled HTML not found: ${entryPath}`);

  const executablePath = browserExecutable();
  const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  const browserPage = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await browserPage.goto(pathToFileURL(entryPath).href, { waitUntil: 'load' });
  await browserPage.evaluate(() => document.fonts && document.fonts.ready);

  const pages = await browserPage.evaluate(() => {
    const meaningfulTextTags = new Set(['H1','H2','H3','H4','H5','H6','P','LI','FIGCAPTION','TD','TH','LABEL']);
    const idOf = (element, index) => element.id || element.getAttribute('data-id') || element.getAttribute('data-id-paragraph-style') || `${element.tagName.toLowerCase()}-${index + 1}`;
    const rectOf = (rect, pageRect) => ({ x: rect.left - pageRect.left, y: rect.top - pageRect.top, w: rect.width, h: rect.height });
    const visible = (element, style, rect) => style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0 && rect.width > 0.5 && rect.height > 0.5;

    return [...document.querySelectorAll('.page')].map((page, pageIndex) => {
      const pageRect = page.getBoundingClientRect();
      const pageStyle = getComputedStyle(page);
      const shapes = [];
      const texts = [];
      const images = [];
      const svgs = [];
      const unsupported = [];
      const all = [...page.querySelectorAll('*')];

      all.forEach((element, index) => {
        const tagName = element.localName.toUpperCase();
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        if (!visible(element, style, rect)) return;
        const box = rectOf(rect, pageRect);
        const objectName = idOf(element, index);
        const pseudoBefore = getComputedStyle(element, '::before').content;
        const pseudoAfter = getComputedStyle(element, '::after').content;
        if ((pseudoBefore && pseudoBefore !== 'none' && pseudoBefore !== 'normal') || (pseudoAfter && pseudoAfter !== 'none' && pseudoAfter !== 'normal')) unsupported.push({ target: objectName, feature: 'pseudo-element' });
        if (style.filter !== 'none' || style.clipPath !== 'none' || style.maskImage !== 'none') unsupported.push({ target: objectName, feature: 'filter/clip/mask' });
        if (style.transform !== 'none') unsupported.push({ target: objectName, feature: 'css-transform' });
        if (style.backgroundImage && style.backgroundImage !== 'none') unsupported.push({ target: objectName, feature: 'background-image/gradient' });

        const background = style.backgroundColor;
        const borders = {
          top: { width: parseFloat(style.borderTopWidth) || 0, color: style.borderTopColor },
          right: { width: parseFloat(style.borderRightWidth) || 0, color: style.borderRightColor },
          bottom: { width: parseFloat(style.borderBottomWidth) || 0, color: style.borderBottomColor },
          left: { width: parseFloat(style.borderLeftWidth) || 0, color: style.borderLeftColor }
        };
        const bgColor = background.match(/rgba?\([^)]*\)/)?.[0] || 'rgba(0,0,0,0)';
        const hasBackground = !/rgba?\(0,\s*0,\s*0,\s*0\)/.test(bgColor) && bgColor !== 'transparent';
        const hasBorder = Object.values(borders).some(border => border.width > 0);
        if (hasBackground || hasBorder) {
          shapes.push({ box, objectName, background, borders, radius: parseFloat(style.borderTopLeftRadius) || 0, opacity: Number(style.opacity) });
        }

        if (tagName === 'IMG') {
          images.push({
            box, objectName, src: element.currentSrc || element.src, fit: style.objectFit || 'contain',
            naturalWidth: element.naturalWidth, naturalHeight: element.naturalHeight,
            alt: element.alt || '', opacity: Number(style.opacity)
          });
          return;
        }
        if (tagName === 'SVG' && element.parentElement?.closest('svg') === null) {
          svgs.push({ box, objectName, svg: element.outerHTML, opacity: Number(style.opacity) });
          return;
        }

        const directText = [...element.childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent).join(' ').trim();
        const isText = meaningfulTextTags.has(tagName) || (directText && !element.querySelector('h1,h2,h3,h4,h5,h6,p,li,figcaption,td,th,label'));
        if (isText) {
          const ancestorText = element.parentElement && element.parentElement.closest('h1,h2,h3,h4,h5,h6,p,li,figcaption,td,th,label');
          if (ancestorText && ancestorText !== element) return;
          const text = (element.innerText || element.textContent || '').replace(/\s+/g, ' ').trim();
          if (text) texts.push({
            box, objectName, text, fontFamily: style.fontFamily, fontSize: parseFloat(style.fontSize) || 16,
            fontWeight: style.fontWeight, fontStyle: style.fontStyle, color: style.color,
            textAlign: style.textAlign, lineHeight: parseFloat(style.lineHeight) || null,
            letterSpacing: parseFloat(style.letterSpacing) || 0, opacity: Number(style.opacity),
            valign: style.alignSelf === 'end' ? 'bottom' : 'top'
          });
        }
      });

      return {
        id: page.getAttribute('data-page') || page.id || `page-${pageIndex + 1}`,
        width: pageRect.width, height: pageRect.height, background: pageStyle.backgroundColor,
        shapes, texts, images, svgs, unsupported,
        overflow: page.scrollWidth > page.clientWidth + 2 || page.scrollHeight > page.clientHeight + 2
      };
    });
  });
  await browser.close();

  if (!pages.length) throw new Error('No .page elements found.');
  const first = pages[0];
  if (pages.some(page => Math.abs(page.width - first.width) > 0.5 || Math.abs(page.height - first.height) > 0.5)) throw new Error('PowerPoint requires one slide size; HTML pages have inconsistent dimensions.');

  const pptx = new PptxGenJS();
  const ratio = first.width / first.height;
  const slideWidth = ratio >= 1 ? 13.333333 : 7.5 * ratio;
  const slideHeight = ratio >= 1 ? 13.333333 / ratio : 7.5;
  pptx.defineLayout({ name: 'HTML_SOURCE', width: slideWidth, height: slideHeight });
  pptx.layout = 'HTML_SOURCE';
  pptx.author = 'Codex HTML to PowerPoint';
  pptx.subject = config.title || 'HTML presentation';
  pptx.title = config.title || 'Presentation';
  pptx.company = 'Codex';
  pptx.lang = config.language || 'zh-CN';
  pptx.theme = { headFontFace: 'Arial', bodyFontFace: 'Arial', lang: config.language || 'zh-CN' };

  const pxPerIn = first.width / slideWidth;
  const warnings = [];
  const unsupported = [];
  const imageMappings = [];
  let textCount = 0, imageCount = 0, shapeCount = 0, svgCount = 0;
  const toIn = value => Math.max(0, value / pxPerIn);

  for (const [pageIndex, sourcePage] of pages.entries()) {
    const slide = pptx.addSlide();
    const bg = color(sourcePage.background, 'FFFFFF');
    slide.background = { color: bg.hex, transparency: bg.transparency };

    for (const item of sourcePage.shapes) {
      const fill = color(item.background, 'FFFFFF');
      const fillTransparency = Math.max(fill.transparency, Math.round((1 - item.opacity) * 100));
      if (fillTransparency < 100) {
        const shapeType = item.radius > 1 ? pptx.ShapeType.roundRect : pptx.ShapeType.rect;
        slide.addShape(shapeType, {
          x: toIn(item.box.x), y: toIn(item.box.y), w: toIn(item.box.w), h: toIn(item.box.h),
          fill: { color: fill.hex, transparency: fillTransparency },
          line: { color: fill.hex, transparency: 100 },
          objectName: safeName(`${item.objectName}-background`, 'Background')
        });
        shapeCount++;
      }
      for (const [side, border] of Object.entries(item.borders)) {
        if (border.width <= 0) continue;
        const lineColor = color(border.color, '000000');
        const lineBox = {
          top: { x: item.box.x, y: item.box.y, w: item.box.w, h: 0 },
          right: { x: item.box.x + item.box.w, y: item.box.y, w: 0, h: item.box.h },
          bottom: { x: item.box.x, y: item.box.y + item.box.h, w: item.box.w, h: 0 },
          left: { x: item.box.x, y: item.box.y, w: 0, h: item.box.h }
        }[side];
        slide.addShape(pptx.ShapeType.line, {
          x: toIn(lineBox.x), y: toIn(lineBox.y), w: toIn(lineBox.w), h: toIn(lineBox.h),
          line: { color: lineColor.hex, transparency: lineColor.transparency, width: Math.max(0.25, border.width * 72 / pxPerIn) },
          objectName: safeName(`${item.objectName}-border-${side}`, 'Border')
        });
        shapeCount++;
      }
    }

    for (const item of sourcePage.images) {
      const source = imageSource(item.src);
      if (!source) { unsupported.push({ page: sourcePage.id, target: item.objectName, feature: 'remote-image', src: item.src }); continue; }
      if (source.path && !fs.existsSync(source.path)) { unsupported.push({ page: sourcePage.id, target: item.objectName, feature: 'missing-image', src: source.path }); continue; }
      if (!(item.naturalWidth > 0 && item.naturalHeight > 0)) {
        unsupported.push({ page: sourcePage.id, target: item.objectName, feature: 'missing-natural-image-size', src: item.src });
        continue;
      }
      const fit = ['cover', 'contain', 'fill'].includes(item.fit) ? item.fit : item.fit === 'scale-down' ? 'contain' : 'contain';
      const objectName = safeName(item.objectName, 'Image');
      const sourceRatio = item.naturalWidth / item.naturalHeight;
      const frameRatio = item.box.w / item.box.h;
      const common = { ...source, transparency: Math.round((1 - item.opacity) * 100), altText: item.alt, objectName };
      if (fit === 'contain') {
        const display = containBox(item.box, item.naturalWidth, item.naturalHeight);
        slide.addImage({ ...common, x: toIn(display.x), y: toIn(display.y), w: toIn(display.w), h: toIn(display.h) });
      } else if (fit === 'cover') {
        slide.addImage({
          ...common,
          x: toIn(item.box.x), y: toIn(item.box.y),
          w: item.naturalWidth / pxPerIn, h: item.naturalHeight / pxPerIn,
          sizing: { type: 'cover', w: toIn(item.box.w), h: toIn(item.box.h) }
        });
      } else {
        slide.addImage({ ...common, x: toIn(item.box.x), y: toIn(item.box.y), w: toIn(item.box.w), h: toIn(item.box.h) });
      }
      imageMappings.push({
        pageIndex: pageIndex + 1, pageId: sourcePage.id, objectName, src: item.src, mode: fit,
        naturalWidth: item.naturalWidth, naturalHeight: item.naturalHeight, sourceRatio, frameRatio,
        expectedShapeRatio: fit === 'contain' ? sourceRatio : frameRatio,
        expectCrop: fit === 'cover' && Math.abs(sourceRatio - frameRatio) / sourceRatio > 0.01,
        intentionalStretch: fit === 'fill'
      });
      imageCount++;
    }

    for (const item of sourcePage.svgs) {
      const data = `data:image/svg+xml;base64,${Buffer.from(item.svg).toString('base64')}`;
      slide.addImage({ data, x: toIn(item.box.x), y: toIn(item.box.y), w: toIn(item.box.w), h: toIn(item.box.h), transparency: Math.round((1 - item.opacity) * 100), objectName: safeName(item.objectName, 'SVG') });
      svgCount++;
    }

    for (const item of sourcePage.texts) {
      const foreground = color(item.color, '000000');
      const fontFace = fontFaceFor(item.fontFamily, item.text);
      const fontSize = Math.max(1, item.fontSize * 72 / pxPerIn);
      const weight = parseInt(item.fontWeight, 10);
      const align = ['left','center','right','justify'].includes(item.textAlign) ? item.textAlign : 'left';
      slide.addText(item.text, {
        x: toIn(item.box.x), y: toIn(item.box.y), w: toIn(item.box.w), h: Math.max(0.05, toIn(item.box.h)),
        margin: 0.02, fontFace, fontSize, color: foreground.hex, transparency: Math.max(foreground.transparency, Math.round((1 - item.opacity) * 100)),
        bold: Number.isFinite(weight) ? weight >= 600 : /bold/i.test(item.fontWeight), italic: item.fontStyle === 'italic',
        align, valign: item.valign === 'bottom' ? 'bottom' : 'top', breakLine: false, fit: 'shrink',
        wrap: !(item.text.length <= 12 && !/\s/.test(item.text)),
        charSpacing: item.letterSpacing ? item.letterSpacing * 72 / pxPerIn : undefined,
        objectName: safeName(item.objectName, 'Text')
      });
      textCount++;
    }

    slide.addNotes(`source-page-id: ${sourcePage.id}\nsource-package: ${configPath}`);
    if (sourcePage.overflow) warnings.push({ page: sourcePage.id, message: 'HTML page reports visible overflow.' });
    for (const item of sourcePage.unsupported) unsupported.push({ page: sourcePage.id, ...item });
  }

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  await pptx.writeFile({ fileName: outputPath });
  const report = {
    ok: unsupported.filter(item => ['remote-image','missing-image','missing-natural-image-size'].includes(item.feature)).length === 0,
    verified: false,
    package: configPath,
    pptx: outputPath,
    pdf: null,
    slideCount: pages.length,
    slideSize: { widthInches: slideWidth, heightInches: slideHeight, ratio },
    editableObjects: { text: textCount, images: imageCount, shapes: shapeCount, svg: svgCount },
    imageMappings,
    aspectPolicy: { tolerance: 0.01, contain: 'preserve-ratio-no-crop', cover: 'preserve-ratio-with-crop', fill: 'explicit-stretch' },
    warnings,
    unsupported
  };
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  process.stdout.write(JSON.stringify(report));
  if (!report.ok) process.exitCode = 2;
}

main().catch(error => { process.stderr.write(error.stack || String(error)); process.exit(1); });
