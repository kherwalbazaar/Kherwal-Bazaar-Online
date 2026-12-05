import fs from 'node:fs';
import path from 'node:path';

const libDir = path.resolve('lib');

function getTsFiles(dir) {
  return fs.readdirSync(dir)
    .filter((f) => f.endsWith('.ts'))
    .map((f) => path.join(dir, f));
}

function extractItems(filePath) {
  const src = fs.readFileSync(filePath, 'utf8');
  const lines = src.split(/\r?\n/);
  const items = [];

  let lastSlug = null;
  let lastKey = null;

  const keyRe = /^\s*(["'`]?)([\w-]+)\1\s*:\s*\{/; // matches product key: {
  const slugRe = /slug:\s*["'`]([^"'`]+)["'`]/;
  const imageRe = /image:\s*["'`]([^"'`]+)["'`]/;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const keyMatch = line.match(keyRe);
    if (keyMatch) {
      lastKey = keyMatch[2];
    }
    const slugMatch = line.match(slugRe);
    if (slugMatch) {
      lastSlug = slugMatch[1];
    }
    const imageMatch = line.match(imageRe);
    if (imageMatch) {
      const url = imageMatch[1];
      items.push({ file: path.relative(process.cwd(), filePath), key: lastKey, slug: lastSlug, url });
    }
  }
  return items;
}

async function checkUrl(url) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (res.ok) {
      return { ok: true, status: res.status };
    }
    // Fallback to GET in case HEAD not supported
    const resGet = await fetch(url, { method: 'GET' });
    return { ok: resGet.ok, status: resGet.status };
  } catch (e) {
    return { ok: false, status: 0, error: String(e && e.message || e) };
  }
}

async function main() {
  const files = getTsFiles(libDir);
  const allItems = files.flatMap(extractItems);

  // De-duplicate by URL while keeping first occurrence metadata
  const byUrl = new Map();
  for (const it of allItems) {
    if (!byUrl.has(it.url)) byUrl.set(it.url, it);
  }

  const results = [];
  for (const [url, meta] of byUrl.entries()) {
    const res = await checkUrl(url);
    results.push({ ...meta, status: res.status, ok: res.ok, error: res.error || null });
  }

  // Save JSON results
  const outDir = path.resolve('scripts');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'image-check-results.json');
  fs.writeFileSync(outPath, JSON.stringify(results, null, 2));

  // Print summary table
  const broken = results.filter(r => !r.ok);
  console.log(`Checked ${results.length} unique image URLs. Broken: ${broken.length}`);
  if (broken.length) {
    console.log('\nBroken URLs:');
    for (const b of broken) {
      console.log(`- ${b.url}  [${b.status}]  file: ${b.file} key: ${b.key || ''} slug: ${b.slug || ''}`);
    }
    console.log(`\nFull results saved to: ${outPath}`);
  } else {
    console.log('All good! Full results saved to:', outPath);
  }
}

main().catch((e) => {
  console.error('Error:', e);
  process.exit(1);
});
