const CATEGORIES = [
  ['cards', 'Cards'],
  ['stickers', 'Stickers'],
  ['comics', 'Comics'],
  // Every figure: action figures, LEGO, statues, busts, vinyl and game miniatures.
  ['figures', 'Figures'],
  ['art', 'Art'],
  ['cosplay', 'Cosplay'],
];
const LABEL = Object.fromEntries(CATEGORIES);

// Same eBay Partner Network search link as EBAY_SEARCH in FRC's cardBasics.ts.
const EPN_CAMPAIGN_ID = '5339272604';
const EBAY_SEARCH = (q, customid = 'ged') =>
  `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(q)}` +
  `&mkcid=1&mkrid=711-53200-19255-0&siteid=0&campid=${EPN_CAMPAIGN_ID}` +
  `&customid=${encodeURIComponent(customid)}&toolid=10001&mkevt=1`;
const EBAY_DISCLOSURE = 'We may earn a commission from eBay links.';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
};

let items = [];
let category = new URLSearchParams(location.search).get('category');
if (!LABEL[category]) category = 'all';

let shown = [];
let current = 0;

const inCategory = (item, key) => key === 'all' || item.categories.includes(key);
const kinds = (item) => [...item.categories.map((c) => LABEL[c]), ...(item.variant ? ['Variant cover'] : [])].join(', ');
const byline = (item) => `${item.maker}, ${item.year}`;

function photo(p, lazy) {
  const img = el('img', { alt: p.alt, width: p.width, height: p.height });
  if (lazy) img.loading = 'lazy';
  img.src = `photos/${p.file}`;
  return img;
}

function work(item) {
  const open = () => openViewer(item);
  const frame = el('button', { type: 'button', className: 'frame', onclick: open }, photo(item.photos[0], true));
  frame.setAttribute('aria-label', `View ${item.name}`);
  const moreText = item.ebay ? 'Details and where to buy' : 'Details';
  const more = el('button', { type: 'button', className: 'more', onclick: open, textContent: moreText });
  more.setAttribute('aria-label', `${moreText}: ${item.name}`);
  return el('article', { className: 'work', id: `work-${item.id}` },
    el('div', { className: 'hang' }, frame),
    el('div', { className: 'label' },
      el('h3', { textContent: item.name }),
      el('p', { className: 'by', textContent: byline(item) }),
      el('p', { className: 'by', textContent: kinds(item) }),
      el('p', { className: 'evidence', textContent: item.evidence }),
      el('p', { className: 'note', textContent: item.note }),
      more));
}

function wall(pieces) {
  const years = new Set(pieces.map((i) => i.year));
  const heading = years.size === 1 ? pieces[0].year : pieces[0].year.slice(0, 4);
  return el('section', { className: 'wall' }, el('h2', { textContent: heading }), el('div', { className: 'row' }, ...pieces.map(work)));
}

function openViewer(item) {
  if (!shown.includes(item)) { category = 'all'; render(); }
  current = shown.indexOf(item);
  $('viewer-photos').replaceChildren(...item.photos.map((p) =>
    el('figure', {}, el('div', { className: 'frame' }, photo(p)), el('figcaption', { textContent: p.caption }))));
  $('plaque').replaceChildren(...[
    el('h2', { id: 'viewer-title', textContent: item.name }),
    el('p', { textContent: byline(item) }),
    el('p', { textContent: kinds(item) }),
    el('p', { className: 'detail', textContent: item.detail }),
    el('p', { className: 'evidence', textContent: item.evidence }),
    el('p', { className: 'note', textContent: item.note }),
    item.ebay && el('a', { className: 'buy', href: EBAY_SEARCH(item.ebay), target: '_blank', rel: 'sponsored noopener', textContent: 'Find on eBay' }),
    item.ebay && el('p', { className: 'disclosure', textContent: EBAY_DISCLOSURE }),
    el('p', { className: 'credit', textContent: `Photo: ${item.credit}` })].filter(Boolean));
  $('prev').disabled = $('next').disabled = shown.length < 2;
  if (!$('viewer').open) $('viewer').showModal();
  $('viewer').scrollTop = 0;
  history.replaceState(null, '', `${location.search}#${item.id}`);
}
const step = (by) => openViewer(shown[(current + by + shown.length) % shown.length]);

function openFromHash() {
  const item = items.find((i) => i.id === location.hash.slice(1));
  if (item) openViewer(item);
}

function render() {
  for (const b of $('filters').children) b.setAttribute('aria-pressed', String(b.dataset.key === category));
  const hasVariants = category === 'comics' && items.some((i) => i.variant);
  $('variant-toggle').hidden = !hasVariants;
  const hideSketches = category === 'cards' && !$('sketches').checked;
  $('sketch-toggle').hidden = category !== 'cards';
  shown = items.filter((i) => inCategory(i, category) && (!hasVariants || !$('variants').checked || i.variant) && !(hideSketches && i.sketch));
  const years = Map.groupBy ? Map.groupBy(shown, (i) => i.year.slice(0, 4))
    : shown.reduce((m, i) => m.set(i.year.slice(0, 4), [...(m.get(i.year.slice(0, 4)) || []), i]), new Map());
  $('walls').replaceChildren(...(shown.length
    ? [...years.values()].map(wall)
    : [el('p', { className: 'empty', textContent: 'Nothing here yet.' })]));
  $('status').textContent = `${shown.length} ${shown.length === 1 ? 'piece' : 'pieces'} shown`;
}

function buildFilters() {
  const countOf = (key) => items.filter((i) => inCategory(i, key)).length;
  if (!countOf(category)) category = 'all';
  // Empty categories stay out of the list until something is added to them.
  const filled = [['all', 'All'], ...CATEGORIES].filter(([key]) => countOf(key));
  $('filters').replaceChildren(...filled.map(([key, label]) => {
    const count = countOf(key);
    const b = el('button', { type: 'button' }, label,
      el('span', { className: 'count', textContent: count }));
    b.dataset.key = key;
    b.addEventListener('click', () => {
      category = key;
      history.replaceState(null, '', key === 'all' ? location.pathname : `?category=${key}`);
      render();
    });
    return b;
  }));
}

// On a phone the categories scroll sideways, so a linked one may start off screen.
function showActiveFilter() {
  const row = $('filters');
  const b = row.querySelector('[aria-pressed="true"]');
  row.scrollLeft = b.offsetLeft - row.offsetLeft - 20;
}

$('foot-disclosure').textContent = EBAY_DISCLOSURE;
$('variants').addEventListener('change', render);
$('sketches').addEventListener('change', render);
$('prev').addEventListener('click', () => step(-1));
$('next').addEventListener('click', () => step(1));
$('viewer-close').addEventListener('click', () => $('viewer').close());
$('viewer').addEventListener('close', () => history.replaceState(null, '', location.pathname + location.search));
$('viewer').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') step(-1);
  if (e.key === 'ArrowRight') step(1);
});
window.addEventListener('hashchange', openFromHash);

// Easter egg: type "doom" anywhere.
let typed = '';
let eggTimer = 0;
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.key.length !== 1) return;
  typed = (typed + e.key.toLowerCase()).slice(-4);
  if (typed !== 'doom' || eggTimer) return;
  typed = '';
  $('egg').showPopover();
  eggTimer = setTimeout(() => { $('egg').hidePopover(); eggTimer = 0; }, 4000);
});

// Light moves across the gold leaf with the pointer.
if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
  $('entrance').addEventListener('pointermove', (e) =>
    $('entrance').style.setProperty('--sheen', `${(e.clientX / innerWidth) * 100}%`));
}

fetch('data/items.json')
  .then((r) => { if (!r.ok) throw new Error(`items.json: ${r.status}`); return r.json(); })
  .then((data) => { items = data; buildFilters(); render(); showActiveFilter(); openFromHash(); })
  .catch((err) => {
    console.error(err);
    $('walls').replaceChildren(el('p', { className: 'empty', textContent: 'The collection did not load. Refresh the page to try again.' }));
  });
