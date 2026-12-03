const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const content = vm.createContext({});

// The design previews also read these files as browser scripts.
for (const name of ['research', 'members', 'news', 'publications', 'stats', 'venues']) {
  const filename = path.join(root, 'content', `${name}.js`);
  vm.runInContext(fs.readFileSync(filename, 'utf8'), content, { filename });
}

function escapeHtml(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  return String(value ?? '').replace(/[&<>"]/g, (character) => entities[character]);
}

const check = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4 10 4 4 8-8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const icons = {
  'fa-robot': '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9 16h6"/>',
  'fa-car': '<path d="M5 16V12l2-5h10l2 5v4M3 16h18v2H3zM7 19v1M17 19v1M8 13h.01M16 13h.01"/>',
  'fa-database': '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
  'fa-chart-line': '<path d="M4 4v16h16M7 15l4-4 3 3 5-6"/>'
};

function researchCard(theme) {
  const icon = icons[theme.icon] || '<circle cx="12" cy="12" r="8"/>';
  const problems = theme.problems.map((problem) => `    <li>${check}<span>${problem}</span></li>`);

  return `<article class="card wide reveal">
  <div class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg></div>
  <h3>${escapeHtml(theme.title)}</h3>
  <p>${theme.summary}</p>
  <ul class="problems">
${problems.join('\n')}
  </ul>
</article>`;
}

const profileLabels = {
  gu: 'University of Gothenburg',
  chalmers: 'Chalmers',
  web: 'Website',
  scholar: 'Google Scholar'
};

function memberCard(member) {
  const links = Object.entries(profileLabels)
    .filter(([key]) => member[key])
    .map(([key, label]) => `      <a class="chip" href="${escapeHtml(member[key])}">${label}</a>`);
  const profiles = links.length ? `\n    <div class="chips">\n${links.join('\n')}\n    </div>` : '';

  return `<article class="card person reveal">
  <img src="${escapeHtml(member.photo)}" alt="${escapeHtml(member.name)}" loading="lazy">
  <div class="body">
    <h3>${escapeHtml(member.name)}</h3>
    <div class="role">${member.role}</div>
    <p>${member.bio}</p>${profiles}
  </div>
</article>`;
}

function publicationEntry(paper) {
  return `<details class="faq-item">
  <summary><span class="t">${escapeHtml(paper.title)}</span><span class="venue">${escapeHtml(paper.venue)}</span></summary>
  <div class="answer">${escapeHtml(paper.authors)} (${escapeHtml(paper.year)}). <a href="${escapeHtml(paper.link)}">Read the paper &rarr;</a></div>
</details>`;
}

function newsCard(item) {
  const link = item.link ? `\n  <a class="more" href="${escapeHtml(item.link)}">Read more &rarr;</a>` : '';
  return `<figure class="quote reveal">
  <span class="date">${escapeHtml(item.date)}</span>
  <h3>${escapeHtml(item.title)}</h3>
  <p>${item.text}</p>${link}
</figure>`;
}

function datasetCard(dataset) {
  return `<article class="card reveal">
  <h3>${escapeHtml(dataset.title)}</h3>
  <p>${dataset.text}</p>
  <a class="more" href="${escapeHtml(dataset.link)}">Open on GitHub &rarr;</a>
</article>`;
}

function statBox(stat) {
  const number = stat.number === 'members' ? content.SEAS_MEMBERS.length : stat.number;
  const suffix = escapeHtml(stat.suffix || '');
  return `<div class="stat"><strong data-count="${escapeHtml(number)}" data-suffix="${suffix}">${escapeHtml(number)}${suffix}</strong><span>${escapeHtml(stat.label)}</span></div>`;
}

function rank(value, topValue) {
  return value
    ? `<span class="rank${value === topValue ? ' top' : ''}">${escapeHtml(value)}</span>`
    : '<span style="color:var(--muted)">&ndash;</span>';
}

function venueRow(venue) {
  return `<tr>
  <td><a href="${escapeHtml(venue.url)}">${escapeHtml(venue.short)}</a><small>${escapeHtml(venue.name)}</small></td>
  <td>${rank(venue.jufo, '3')}</td>
  <td>${rank(venue.core, 'A*')}</td>
</tr>`;
}

const sections = {
  'hero-lead': [content.SEAS_FOCUS],
  'research-grid': content.SEAS_RESEARCH.map(researchCard),
  stats: content.SEAS_STATS.map(statBox),
  'people-grid': content.SEAS_MEMBERS.map(memberCard),
  'news-list': content.SEAS_NEWS.slice(0, content.SEAS_NEWS_SHOWN).map(newsCard),
  'pubs-more': content.SEAS_PUBS_MORE.map((link, index) => {
    const variant = index === 0 ? 'primary' : 'ghost';
    return `<a class="btn btn-${variant}" href="${escapeHtml(link.url)}">${escapeHtml(link.label)}</a>`;
  }),
  'pubs-list': content.SEAS_PUBS.slice(0, content.SEAS_PUBS_SHOWN).map(publicationEntry),
  'datasets-grid': content.SEAS_DATASETS.slice(0, content.SEAS_DATASETS_SHOWN).map(datasetCard),
  vj: content.SEAS_VENUES_JOURNALS.map(venueRow),
  vc: content.SEAS_VENUES_CONFERENCES.map(venueRow)
};

const homepage = path.join(root, 'index.html');
const original = fs.readFileSync(homepage, 'utf8');
const newline = original.includes('\r\n') ? '\r\n' : '\n';
let html = original.replace(/\r\n/g, '\n');

for (const [id, blocks] of Object.entries(sections)) {
  const start = `<!-- render:${id} -->`;
  const end = `<!-- /render:${id} -->`;
  const region = new RegExp(`^( +)${start}\n[\\s\\S]*?^\\1${end}$`, 'm');
  if (!region.test(html)) throw new Error(`Missing render markers for ${id} in ${homepage}`);

  html = html.replace(region, (_match, indent) => {
    const lines = blocks.flatMap((block) => block.split('\n'));
    return [start, ...lines, end].map((line) => indent + line).join('\n');
  });
}

const rendered = html.replace(/\n/g, newline);
if (rendered !== original) fs.writeFileSync(homepage, rendered, 'utf8');
