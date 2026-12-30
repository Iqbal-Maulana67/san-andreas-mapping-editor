import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const BASE = 'https://dev.prineside.com';
const ROOT = `${BASE}/en/gtasa_samp_model_id/`;
const OUTPUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'model-catalog.json');
const PLAN_ONLY = process.argv.includes('--plan');
const REQUEST_GAP_MS = 300;
let lastRequestAt = 0;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getHtml(url) {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const gap = Math.max(0, REQUEST_GAP_MS - (Date.now() - lastRequestAt));
    if (gap) await sleep(gap);
    lastRequestAt = Date.now();
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'SanAndreasMappingEditorCatalog/1.0 (public metadata; source attributed)' },
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.text();
    } catch (error) {
      if (attempt === 3) throw new Error(`${url}: ${error.message}`);
      await sleep(attempt * 1_500);
    }
  }
}

function decodeHtml(value) {
  return value.replace(/&#(x[\da-f]+|\d+);|&([a-z]+);/gi, (_, code, named) => {
    if (code) return String.fromCodePoint(code[0].toLowerCase() === 'x' ? parseInt(code.slice(1), 16) : Number(code));
    return { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' }[named.toLowerCase()] ?? `&${named};`;
  });
}

function attribute(tag, name) {
  const match = tag.match(new RegExp(`\\b${name}="([^"]*)"`, 'i'));
  return match ? decodeHtml(match[1]) : null;
}

function parseLinks(html) {
  return [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].map((match) => ({
    href: attribute(match[1], 'href'),
    label: decodeHtml(match[2].replace(/<[^>]*>/g, '').trim().replace(/\s+/g, ' ')),
  }));
}

function parseCategories(html) {
  const seen = new Set();
  return parseLinks(html).filter(({ href, label }) => {
    const slug = href?.match(/^\/en\/gtasa_samp_model_id\/category\/([\w-]+)\/$/)?.[1];
    if (!slug || !label || seen.has(slug)) return false;
    seen.add(slug);
    return true;
  }).map(({ href, label }) => ({
    id: href.match(/\/category\/([\w-]+)\/$/)[1],
    name: label,
    url: new URL(href, BASE).href,
  }));
}

function parseModelCards(html) {
  return [...html.matchAll(/<a\b([^>]*\bclass="[^"]*\bmp-item\b[^"]*"[^>]*)>([\s\S]*?)<\/a>/gi)].map(([_, tag, body]) => {
    const id = Number(attribute(tag, 'data-model'));
    const image = body.match(/<img\b([^>]*)>/i)?.[1] ?? '';
    return {
      id,
      name: attribute(tag, 'data-name') ?? '',
      description: attribute(tag, 'data-title') || null,
      radius: Number(attribute(tag, 'data-radius')),
      length: Number(attribute(tag, 'data-length')),
      width: Number(attribute(tag, 'data-width')),
      height: Number(attribute(tag, 'data-height')),
      isSampModel: attribute(tag, 'data-samp') === '1',
      hasGifPreview: attribute(tag, 'data-gif') === '1',
      imageUrl: attribute(image, 'src'),
      sourceUrl: new URL(attribute(tag, 'href'), BASE).href,
      categoryIds: [],
    };
  });
}

function pageCount(html) {
  const count = Number(html.match(/Found\s+([\d,]+)\s+models/i)?.[1].replaceAll(',', ''));
  if (!Number.isInteger(count) || count < 1) throw new Error('Jumlah model kategori tidak ditemukan');
  return { count, pages: Math.ceil(count / 60) };
}

function pageUrl(categoryUrl, page) {
  const url = new URL(categoryUrl);
  url.searchParams.set('sort', 'model-asc');
  if (page > 1) url.searchParams.set('page', String(page));
  return url.href;
}

async function main() {
  const home = await getHtml(ROOT);
  const categories = parseCategories(home);
  if (!categories.some(({ id }) => id === 'all')) throw new Error('Kategori all tidak ditemukan');
  console.log(`Found ${categories.length} categories`);

  const firstPages = new Map();
  for (const category of categories) {
    const html = await getHtml(pageUrl(category.url, 1));
    const { count, pages } = pageCount(html);
    category.modelCount = count;
    category.pageCount = pages;
    firstPages.set(category.id, html);
    console.log(`${category.id}: ${count} models, ${pages} pages`);
  }

  if (PLAN_ONLY) return;

  const all = categories.find(({ id }) => id === 'all');
  const models = new Map();
  for (let page = 1; page <= all.pageCount; page += 1) {
    const html = page === 1 ? firstPages.get('all') : await getHtml(pageUrl(all.url, page));
    const cards = parseModelCards(html);
    if (cards.length !== Math.min(60, all.modelCount - (page - 1) * 60)) throw new Error(`Page all/${page}: jumlah kartu tidak sesuai`);
    for (const card of cards) {
      if (!Number.isInteger(card.id) || !card.name || !card.imageUrl) throw new Error(`Page all/${page}: kartu tidak lengkap`);
      if (models.has(card.id)) throw new Error(`Model ID duplikat: ${card.id}`);
      models.set(card.id, card);
    }
    if (page % 20 === 0 || page === all.pageCount) console.log(`All models: ${page}/${all.pageCount} pages`);
  }
  if (models.size !== all.modelCount) throw new Error(`Total model tidak sesuai: ${models.size} != ${all.modelCount}`);

  for (const category of categories.filter(({ id }) => id !== 'all')) {
    const ids = new Set();
    for (let page = 1; page <= category.pageCount; page += 1) {
      const html = page === 1 ? firstPages.get(category.id) : await getHtml(pageUrl(category.url, page));
      const cards = parseModelCards(html);
      if (cards.length !== Math.min(60, category.modelCount - (page - 1) * 60)) throw new Error(`${category.id}/${page}: jumlah kartu tidak sesuai`);
      for (const card of cards) {
        if (!models.has(card.id)) throw new Error(`${category.id}: model ${card.id} tidak ada di katalog all`);
        ids.add(card.id);
      }
    }
    if (ids.size !== category.modelCount) throw new Error(`${category.id}: jumlah model unik tidak sesuai`);
    for (const id of ids) models.get(id).categoryIds.push(category.id);
    console.log(`Mapped ${category.id}: ${ids.size} models`);
  }

  const catalog = {
    schemaVersion: 1,
    sourceUrl: ROOT,
    scrapedAt: new Date().toISOString(),
    units: 'metres',
    imagePolicy: 'External source URLs only; image files are not bundled.',
    categories,
    models: [...models.values()].sort((a, b) => a.id - b.id),
  };
  await mkdir(dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  console.log(`Wrote ${catalog.models.length} models to ${OUTPUT}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
