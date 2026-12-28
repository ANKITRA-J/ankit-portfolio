import fs from 'node:fs/promises';
import path from 'node:path';

const USER = process.env.GITHUB_USERNAME || 'ANKITRA-J';
const TOKEN = process.env.GITHUB_TOKEN || '';
const OUT = path.resolve('src/data/github.json');

const headers = {
  'User-Agent': 'ankit-portfolio-sync',
  Accept: 'application/vnd.github+json',
  ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
};

// Exclude profile repo and standalone HTML repos (e.g. HTML reference book)
const EXCLUDE_NAMES = new Set([USER.toLowerCase(), 'mar-wiki-reference']);
const EXCLUDE_LANGS = new Set(['HTML']);

async function ghFetch(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`${res.status} ${res.statusText} for ${url}`);
  }
  return res.json();
}

async function fetchContributionCalendar() {
  if (!TOKEN) return null;
  const query = `
    query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                color
              }
            }
          }
        }
      }
    }
  `;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables: { login: USER } }),
  });
  if (!res.ok) return null;
  const json = await res.json();
  const cal = json?.data?.user?.contributionsCollection?.contributionCalendar;
  if (!cal) return null;
  return {
    total: cal.totalContributions,
    weeks: cal.weeks.map((w) =>
      w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount }))
    ),
  };
}

async function main() {
  const profile = await ghFetch(`https://api.github.com/users/${USER}`);
  const allRepos = await ghFetch(
    `https://api.github.com/users/${USER}/repos?per_page=100&sort=pushed`
  );

  // Include ALL non-fork original code repos, excluding HTML repos & profile README repo
  const original = allRepos.filter((r) => !r.fork);
  const trackedRepos = original.filter(
    (r) =>
      !EXCLUDE_NAMES.has(r.name.toLowerCase()) &&
      !EXCLUDE_LANGS.has(r.language || '')
  );

  const pinnedRepos = trackedRepos.map((r) => ({
    name: r.name,
    description: r.description || '',
    url: r.html_url,
    homepage: r.homepage || '',
    language: r.language || 'Code',
    stars: r.stargazers_count,
    forks: r.forks_count,
    pushedAt: r.pushed_at.slice(0, 10),
  }));

  // Aggregate recent commits across top 12 most recently pushed tracked repos (rate-limit safe)
  const commitSources = pinnedRepos.slice(0, 12);
  const commitBuckets = await Promise.all(
    commitSources.map(async (repo) => {
      try {
        const list = await ghFetch(
          `https://api.github.com/repos/${USER}/${repo.name}/commits?per_page=5`
        );
        return list.map((c) => {
          const firstLine = c.commit.message.split('\n')[0].trim();
          return {
            repo: repo.name,
            sha: c.sha.slice(0, 7),
            date: c.commit.author.date.slice(0, 10),
            iso: c.commit.author.date,
            message: firstLine.length > 88 ? firstLine.slice(0, 85).replace(/\s+\S*$/, '') + '…' : firstLine,
            url: c.html_url,
          };
        });
      } catch {
        return [];
      }
    })
  );

  const recentCommits = commitBuckets
    .flat()
    .sort((a, b) => (a.iso < b.iso ? 1 : -1))
    .slice(0, 14)
    .map(({ iso, ...rest }) => rest);

  // Language byte summary across tracked non-HTML repos (strip HTML bytes too)
  const langBytes = {};
  await Promise.all(
    trackedRepos.map(async (repo) => {
      try {
        const langs = await ghFetch(
          `https://api.github.com/repos/${USER}/${repo.name}/languages`
        );
        for (const [k, v] of Object.entries(langs)) {
          if (k === 'HTML' || k === 'CSS') continue;
          langBytes[k] = (langBytes[k] || 0) + v;
        }
      } catch {
        // ignore rate-limited optional call
      }
    })
  );

  const totalBytes = Object.values(langBytes).reduce((a, b) => a + b, 0);
  const topLanguages = Object.entries(langBytes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, bytes]) => ({
      name,
      bytes,
      share: totalBytes ? Number(((bytes / totalBytes) * 100).toFixed(1)) : 0,
    }));

  let calendar = await fetchContributionCalendar();
  let calendarSource = 'graphql';

  if (!calendar) {
    calendarSource = 'public-commits-sample';
    const counts = new Map();
    for (const c of commitBuckets.flat()) {
      counts.set(c.date, (counts.get(c.date) || 0) + 1);
    }
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const numWeeks = 26;
    const start = new Date(today);
    start.setUTCDate(start.getUTCDate() - numWeeks * 7 + (6 - start.getUTCDay()) + 1);

    const weeks = [];
    let total = 0;
    for (let w = 0; w < numWeeks; w++) {
      const days = [];
      for (let d = 0; d < 7; d++) {
        const cur = new Date(start);
        cur.setUTCDate(start.getUTCDate() + w * 7 + d);
        const key = cur.toISOString().slice(0, 10);
        const count = counts.get(key) || 0;
        total += count;
        days.push({ date: key, count });
      }
      weeks.push(days);
    }
    calendar = { total, weeks };
  }

  const payload = {
    fetchedAt: new Date().toISOString().slice(0, 10),
    username: profile.login,
    name: 'Ankit Raj',
    location: (profile.location || '').trim(),
    profileUrl: profile.html_url,
    publicRepos: profile.public_repos,
    originalRepos: trackedRepos.length,
    followers: profile.followers,
    following: profile.following,
    calendarSource,
    calendar,
    pinnedRepos,
    recentCommits,
    topLanguages,
  };

  await fs.mkdir(path.dirname(OUT), { recursive: true });
  await fs.writeFile(OUT, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`Wrote ${OUT} (${pinnedRepos.length} non-HTML original repos, ${recentCommits.length} commits, source=${calendarSource})`);
}

main().catch((err) => {
  console.error('GitHub sync failed:', err.message);
  process.exit(1);
});
