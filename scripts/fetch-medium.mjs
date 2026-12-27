import fs from 'node:fs/promises';
import path from 'node:path';

const HANDLE = (process.env.MEDIUM_USERNAME || '').replace(/^@/, '').trim();
const OUT = path.resolve('src/data/medium.json');

const TECH_KEYWORDS = [
  ['FPGA', /\bfpga\b|\bverilog\b|\bslg47910\b|\barty\b|\blut\b|\bbram\b/i],
  ['C++', /\bc\+\+\b|\bcpp\b|\bimgui\b|\bopengl\b/i],
  ['Rust', /\brust\b|\bcargo\b|\bwasm\b/i],
  ['ESP32-S3', /\besp32\b|\bsram\b|\buart\b|\bspi\b|\bdma\b/i],
  ['SNN / AI', /\bsnn\b|\bneuron\b|\bsynapse\b|\bconnectome\b|\bquantiz/i],
  ['CUDA / GPU', /\bcuda\b|\bgpu\b|\bsimt\b|\bframebuffer\b|\bshader\b/i],
  ['RISC-V / ARM', /\brisc-v\b|\brv32\b|\barm64?\b/i],
  ['HFT / Low-Latency', /\bhft\b|\border\s?book\b|\block-free\b|\bcache.?line\b|\blatency\b/i],
  ['PQC / Crypto', /\bml-kem\b|\bslh-dsa\b|\bpost-quantum\b|\benigma\b|\bsha-256\b/i],
  ['Python', /\bpython\b|\bpytest\b|\bnumpy\b/i],
];

function detectTags(text) {
  return TECH_KEYWORDS.filter(([, rx]) => rx.test(text)).map(([label]) => label).slice(0, 5);
}

function stripHtml(html = '') {
  return html
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function parseTag(block, tag) {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i'));
  return m ? m[1] : '';
}

async function main() {
  if (!HANDLE) {
    console.log('MEDIUM_USERNAME not set — keeping existing src/data/medium.json');
    return;
  }
  const url = `https://medium.com/feed/@${HANDLE}`;
  const res = await fetch(url, { headers: { 'User-Agent': 'portfolio-medium-sync' } });
  if (!res.ok) throw new Error(`${res.status} fetching ${url}`);
  const xml = await res.text();
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0, 6);

  const articles = items.map((m) => {
    const body = m[1];
    const title = stripHtml(parseTag(body, 'title'));
    const link = stripHtml(parseTag(body, 'link'));
    const pubDate = stripHtml(parseTag(body, 'pubDate'));
    const content = stripHtml(parseTag(body, 'content:encoded') || parseTag(body, 'description'));
    const date = pubDate ? new Date(pubDate).toISOString().slice(0, 10) : '';
    const snippet = content.slice(0, 210) + (content.length > 210 ? '…' : '');
    const tags = detectTags(`${title} ${content}`);
    const words = content.split(/\s+/).filter(Boolean).length;
    const readMin = Math.max(1, Math.round(words / 220));
    return {
      title,
      url: link,
      date,
      readTime: `${readMin} min read`,
      snippet,
      tags: tags.length ? tags : ['Engineering'],
      source: 'medium-rss',
    };
  });

  const payload = {
    fetchedAt: new Date().toISOString().slice(0, 10),
    handle: `@${HANDLE}`,
    source: 'medium-rss',
    articles,
  };
  await fs.mkdir(path.dirname(OUT), { recursive: true });
  await fs.writeFile(OUT, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`Wrote ${OUT} (${articles.length} Medium articles for @${HANDLE})`);
}

main().catch((err) => {
  console.error('Medium RSS sync failed:', err.message);
  process.exit(1);
});
