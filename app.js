const CATEGORIES = [
  ['cards', 'Cards'],
  ['stickers', 'Stickers'],
  ['comics', 'Comics'],
  ['figures', 'Action figures'],
  ['lego', 'LEGO'],
  ['statues', 'Statues and busts'],
  ['vinyl', 'Funko and vinyl'],
  ['minis', 'Minis and games'],
  ['art', 'Art and prints'],
  ['cosplay', 'Cosplay and replicas'],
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

const inCategory = (item, key) => key === 'all' || item.categories.includes(key);

function photo(p, lazy) {
  const img = el('img', { alt: p.alt, width: p.width, height: p.height });
  if (lazy) img.loading = 'lazy';
  img.src = `photos/${p.file}`;
  return img;
}

function tile(item) {
  const n = item.photos.length;
  const thumb = el('button', { type: 'button', className: 'thumb' }, photo(item.photos[0], true),
    n > 1 && el('span', { className: 'photo-count', textContent: `${n} photos` }));
  thumb.setAttribute('aria-label', `View ${n > 1 ? `${n} photos` : 'the photo'} of ${item.name}`);
  thumb.addEventListener('click', () => openViewer(item));

  const buy = el('a', { className: 'pill', href: EBAY_SEARCH(item.ebay), target: '_blank', rel: 'sponsored noopener', textContent: 'Find on eBay' });
  buy.setAttribute('aria-label', `Find ${item.name} on eBay`);

  const kinds = item.categories.map((c) => LABEL[c]);
  if (item.variant) kinds.push('Variant cover');
  return el('article', { className: 'tile', id: item.id }, thumb,
    el('div', { className: 'info' },
      el('p', { className: 'year-line', textContent: item.year }),
      el('p', { className: 'meta', textContent: `${item.maker} · ${kinds.join(' · ')}` }),
      el('h2', { textContent: item.name }),
      el('p', { className: 'set', textContent: item.detail }),
      el('p', { className: 'evidence', textContent: item.evidence }),
      el('p', { className: 'note', textContent: item.note }),
      el('div', { className: 'buy' }, buy,
        el('p', { className: 'disclosure', textContent: EBAY_DISCLOSURE }),
        el('p', { className: 'credit', textContent: `Photo: ${item.credit}` }))));
}

function openViewer(item) {
  $('viewer-title').textContent = item.name;
  $('viewer-photos').replaceChildren(...item.photos.map((p) =>
    el('figure', {}, photo(p), el('figcaption', { textContent: p.caption }))));
  $('viewer').showModal();
}

function render() {
  for (const b of $('filters').children) b.setAttribute('aria-pressed', String(b.dataset.key === category));
  const hasVariants = category === 'comics' && items.some((i) => i.variant);
  $('variant-toggle').hidden = !hasVariants;
  const shown = items.filter((i) => inCategory(i, category) && (!hasVariants || !$('variants').checked || i.variant));
  $('items').replaceChildren(...(shown.length
    ? shown.map(tile)
    : [el('p', { className: 'empty', textContent: `No ${category === 'lego' ? 'LEGO' : LABEL[category].toLowerCase()} listed yet.` })]));
  $('status').textContent = `${shown.length} ${shown.length === 1 ? 'item' : 'items'} shown`;
}

function buildFilters() {
  $('filters').replaceChildren(...[['all', 'All'], ...CATEGORIES].map(([key, label]) => {
    const count = items.filter((i) => inCategory(i, key)).length;
    const b = el('button', { type: 'button', className: count ? 'pill' : 'pill is-empty' }, label,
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

// On a phone the pills scroll sideways, so a linked category may start off screen.
function showActivePill() {
  const row = $('filters');
  const pill = row.querySelector('[aria-pressed="true"]');
  row.scrollLeft = pill.offsetLeft - row.offsetLeft - 12;
}

$('foot-disclosure').textContent = EBAY_DISCLOSURE;
$('variants').addEventListener('change', render);
$('viewer-close').addEventListener('click', () => $('viewer').close());
$('viewer').addEventListener('click', (e) => { if (e.target === $('viewer')) $('viewer').close(); });

fetch('data/items.json')
  .then((r) => { if (!r.ok) throw new Error(`items.json: ${r.status}`); return r.json(); })
  .then((data) => { items = data; buildFilters(); render(); showActivePill(); })
  .catch((err) => {
    console.error(err);
    $('items').replaceChildren(el('p', { className: 'empty', textContent: 'The catalogue did not load. Refresh the page to try again.' }));
  });
