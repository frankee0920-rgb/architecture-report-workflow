'use strict';

const fs = require('node:fs');
const path = require('node:path');

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

const configPath = path.resolve(process.argv[2] || '');
if (!configPath || !fs.existsSync(configPath)) fail(`Package config not found: ${configPath}`);

const root = path.dirname(configPath);
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
if (!Array.isArray(config.pages) || config.pages.length === 0) fail('deck.config.json must contain pages.');

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

const styles = (config.styles || []).map(file => {
  const full = path.resolve(root, file);
  if (!fs.existsSync(full)) fail(`Stylesheet not found: ${full}`);
  return `<style data-source-file="${esc(file)}">\n${fs.readFileSync(full, 'utf8')}\n</style>`;
}).join('\n');

const pages = config.pages.map((page, index) => {
  if (!page.id || !page.file) fail(`Page ${index + 1} must define id and file.`);
  const full = path.resolve(root, page.file);
  if (!fs.existsSync(full)) fail(`Page file not found: ${full}`);
  let html = fs.readFileSync(full, 'utf8').trim();
  if (!/^<section\b[^>]*class=["'][^"']*\bpage\b/i.test(html)) {
    fail(`Page file must contain one root section.page: ${page.file}`);
  }
  if (!/\bdata-page=/.test(html)) {
    html = html.replace(/^<section\b/, `<section data-page="${esc(page.id)}"`);
  }
  if (!/\bdata-id-source-file=/.test(html)) {
    html = html.replace(/^<section\b/, `<section data-id-source-file="${esc(page.file)}"`);
  }
  return html;
}).join('\n');

const entry = path.resolve(root, config.entry || 'deck.html');
const document = `<!doctype html>
<html lang="${esc(config.language || 'zh-CN')}">
<head>
  <meta charset="utf-8">
  <title>${esc(config.title || config.id || 'Presentation')}</title>
  <!-- Generated file. Edit pages/*.html, styles/*.css and deck.config.json. -->
${styles}
</head>
<body>
  <main class="deck" data-id-document="${esc(config.id || path.basename(root))}" data-id-profile="${esc(config.profile || 'presentation')}" data-id-source-package-config="${esc(path.basename(configPath))}" data-id-source-package-schema="${esc(config.schemaVersion || 1)}">
${pages}
  </main>
</body>
</html>
`;

fs.writeFileSync(entry, document, 'utf8');
process.stdout.write(JSON.stringify({ ok: true, packagePath: configPath, entryPath: entry, pageCount: config.pages.length }));
