const CATEGORIES = [
  ['cards', 'Cards'],
  ['stickers', 'Stickers'],
  ['comics', 'Comics/books'],
  // Every figure: action figures, LEGO, statues, busts, vinyl and game miniatures.
  ['figures', 'Figures'],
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
// The gallery opens on Cards. ?category=all shows everything.
const HOME = 'cards';
let category = new URLSearchParams(location.search).get('category');
if (category === 'art') category = 'comics'; // old links
if (category !== 'all' && !LABEL[category]) category = HOME;

let shown = [];
let current = 0;

const inCategory = (item, key) => key === 'all' || item.categories.includes(key);
const kinds = (item) => [...item.categories.map((c) => LABEL[c]), ...(item.variant ? ['Variant cover'] : []), ...(item.rarity ? [item.rarity] : [])].join(', ');
const byline = (item) => `${item.maker}, ${item.year}`;

function photo(p, lazy) {
  const img = el('img', { alt: p.alt, width: p.width, height: p.height });
  if (lazy) img.loading = 'lazy';
  if (p.crop) { img.style.objectFit = 'cover'; img.style.objectPosition = p.crop; }
  if (p.backdrop) img.style.background = p.backdrop;
  img.src = `photos/${p.file}`;
  return img;
}

// A landscape card hangs the right way up. This turns it on its side, to match the portrait cards.
function rotateButton(item, frame) {
  const b = el('button', { type: 'button', className: 'rotate' });
  b.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 8A5.5 5.5 0 1 1 11.6 3.8M13.5 1.8v3h-3"/></svg>Rotate';
  b.setAttribute('aria-label', `Rotate ${item.name}`);
  b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', () => b.setAttribute('aria-pressed', String(frame.classList.toggle('turned'))));
  return b;
}

function work(item) {
  const open = () => openViewer(item);
  const [first] = item.photos;
  const frame = el('button', { type: 'button', className: 'frame', onclick: open }, photo(first, true));
  frame.setAttribute('aria-label', `View ${item.name}`);
  const moreText = item.ebay ? 'Details and where to buy' : 'Details';
  const more = el('button', { type: 'button', className: 'more', onclick: open, textContent: moreText });
  more.setAttribute('aria-label', `${moreText}: ${item.name}`);
  return el('article', { className: item.categories.includes('figures') ? 'work figure' : 'work', id: `work-${item.id}` },
    el('div', { className: 'hang' }, frame),
    el('div', { className: 'label' },
      el('h3', { textContent: item.name }),
      el('p', { className: 'by', textContent: byline(item) }),
      el('p', { className: 'by', textContent: kinds(item) }),
      el('p', { className: 'note', textContent: item.short || item.note }),
      el('div', { className: 'actions' }, more, first.rotate && rotateButton(item, frame))));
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

// What the checkboxes under each category leave on the wall.
const KEEP = {
  comics: (i) => (!$('standards').checked || i.standard) && (!$('variants').checked || i.variant),
  cards: (i) => !($('no-duplicates').checked && i.duplicate) && !($('no-text').checked && i.text) && ($('sketches').checked || !i.sketch),
};

// Every plaque on the page is as tall as the one with the most to say.
function levelPlaques() {
  const plaques = [...$('walls').querySelectorAll('.label')];
  $('walls').style.removeProperty('--plaque');
  if (plaques.length) $('walls').style.setProperty('--plaque', `${Math.ceil(Math.max(...plaques.map((p) => p.getBoundingClientRect().height)))}px`);
}

function render() {
  for (const b of $('filters').children) b.setAttribute('aria-pressed', String(b.dataset.key === category));
  $('cover-toggles').hidden = category !== 'comics';
  $('card-toggles').hidden = category !== 'cards';
  shown = items.filter((i) => inCategory(i, category) && (!KEEP[category] || KEEP[category](i)));
  const years = Map.groupBy ? Map.groupBy(shown, (i) => i.year.slice(0, 4))
    : shown.reduce((m, i) => m.set(i.year.slice(0, 4), [...(m.get(i.year.slice(0, 4)) || []), i]), new Map());
  $('walls').replaceChildren(...(shown.length
    ? [...years.values()].map(wall)
    : [el('p', { className: 'empty', textContent: 'Nothing here yet.' })]));
  levelPlaques();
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
      history.replaceState(null, '', key === HOME ? location.pathname : `?category=${key}`);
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
window.addEventListener('resize', levelPlaques);
document.fonts.addEventListener('loadingdone', levelPlaques);
// A cover is standard or a variant, so ticking one box clears the other.
for (const [id, other] of [['standards', 'variants'], ['variants', 'standards']]) {
  $(id).addEventListener('change', () => { if ($(id).checked) $(other).checked = false; render(); });
}
for (const id of ['no-duplicates', 'no-text', 'sketches']) $(id).addEventListener('change', render);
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

// Click the card in the entrance and Doom's magic leaves his open hand.
const HAND = [0.19, 0.31]; // where things sit in the photo, across and down
const EYES = [[0.47, 0.295], [0.55, 0.298]];
const CAST = 1700; // milliseconds
let casting = 0;

function lightning(x1, y1, x2, y2) {
  let points = [[x1, y1], [x2, y2]];
  for (let sway = Math.hypot(x2 - x1, y2 - y1) * 0.16; sway > 3; sway /= 2) {
    points = points.flatMap((p, i) => {
      const q = points[i + 1];
      return q ? [p, [(p[0] + q[0]) / 2 + (Math.random() - 0.5) * sway * 2, (p[1] + q[1]) / 2 + (Math.random() - 0.5) * sway * 2]] : [p];
    });
  }
  return points;
}

function castMagic() {
  const entrance = $('entrance');
  entrance.classList.remove('cast');
  void entrance.offsetWidth; // start the glow again on a second click
  entrance.classList.add('cast');
  cancelAnimationFrame(casting);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = $('magic');
  const box = entrance.getBoundingClientRect();
  const card = $('summon').querySelector('img').getBoundingClientRect();
  const at = ([x, y]) => [card.left - box.left + card.width * x, card.top - box.top + card.height * y];
  const scale = Math.min(devicePixelRatio || 1, 2);
  canvas.width = box.width * scale;
  canvas.height = box.height * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.lineCap = ctx.lineJoin = 'round';

  const [hx, hy] = at(HAND);
  const size = card.width;
  const ends = Array.from({ length: 9 }, (_, i) => {
    const angle = (i / 9) * Math.PI * 2 + Math.random() * 0.5;
    return [hx + Math.cos(angle) * box.width * (0.3 + Math.random() * 0.3), hy + Math.sin(angle) * box.height * (0.3 + Math.random() * 0.25)];
  });
  const sparks = Array.from({ length: 130 }, () => {
    const angle = Math.random() * Math.PI * 2;
    const speed = size * (0.4 + Math.random() * 2.6);
    return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r: 1.5 + Math.random() * 4, life: 0.5 + Math.random() * 0.5 };
  });
  const orb = (x, y, r, strength) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(226, 255, 232, ${strength})`);
    g.addColorStop(0.25, `rgba(61, 214, 118, ${strength * 0.85})`);
    g.addColorStop(1, 'rgba(14, 128, 62, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };

  let bolts = [];
  let drawnAt = -Infinity;
  const start = performance.now();
  const frame = (now) => {
    const t = Math.max(0, now - start);
    const p = t / CAST;
    ctx.clearRect(0, 0, box.width, box.height);
    if (p >= 1) { entrance.classList.remove('cast'); return; }
    const fade = p < 0.35 ? 1 : 1 - (p - 0.35) / 0.65;
    const reach = Math.min(1, t / 220);
    if (now - drawnAt > 110) { // the bolts writhe instead of holding still
      bolts = ends.map(([x, y]) => lightning(hx, hy, x, y));
      drawnAt = now;
    }
    // White marble hides light, so each bolt has a dark green edge around its bright core.
    for (const [width, colour] of [[11, `rgba(16, 140, 66, ${0.22 * fade})`], [4.5, `rgba(10, 122, 54, ${0.85 * fade})`], [1.6, `rgba(190, 255, 208, ${fade})`]]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      ctx.beginPath();
      for (const bolt of bolts) bolt.slice(0, Math.ceil(bolt.length * reach)).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
    for (const s of sparks) {
      const left = 1 - p / s.life;
      if (left <= 0) continue;
      const drift = (1 - Math.exp(-2.6 * (t / 1000))) / 2.6;
      ctx.fillStyle = `rgba(22, 158, 76, ${left})`;
      ctx.beginPath();
      ctx.arc(hx + s.vx * drift, hy + s.vy * drift - 26 * p * p, s.r * (0.4 + left * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    orb(hx, hy, size * 0.42 * (0.6 + 0.4 * reach), 0.95 * fade);
    for (const eye of EYES) orb(...at(eye), size * 0.09, fade);
    casting = requestAnimationFrame(frame);
  };
  casting = requestAnimationFrame(frame);
}
$('summon').addEventListener('click', castMagic);
$('entrance').addEventListener('animationend', () => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) $('entrance').classList.remove('cast'); });

// Light moves across the gold leaf with the pointer.
if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
  $('entrance').addEventListener('pointermove', (e) =>
    $('entrance').style.setProperty('--sheen', `${(e.clientX / innerWidth) * 100}%`));
}

// The opening: black title cards cut against close-ups, then the white gallery.
// The song plays in YouTube's own player, which hangs under the entrance.
const SONG = 'gSJeHDlhYls';
const SONG_START = 11.55; // seconds in, where the beat drops
const BEAT = 687.5; // milliseconds
let player;
let playerReady;

function loadPlayer() {
  playerReady ??= new Promise((resolve, reject) => {
    $('screening').hidden = false;
    window.onYouTubeIframeAPIReady = () => {
      player = new YT.Player('player', {
        videoId: SONG, host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%',
        playerVars: { playsinline: 1, rel: 0 },
        events: {
          onReady: () => { player.setVolume(60); $('music').hidden = false; resolve(); },
          onError: reject,
          onStateChange: ({ data }) => {
            const on = data === YT.PlayerState.PLAYING || data === YT.PlayerState.BUFFERING;
            $('music').textContent = on ? 'Stop music' : 'Play music';
          },
        },
      });
    };
    document.head.append(el('script', { src: 'https://www.youtube.com/iframe_api', onerror: reject }));
  });
  // Blocked or offline: take the empty frame down and carry on without it.
  Promise.race([playerReady, wait(12000).then(() => { if (!player?.playVideo) throw new Error('YouTube did not load'); })])
    .catch(() => { $('screening').hidden = $('music').hidden = true; });
  return playerReady;
}
const playing = () => player?.getPlayerState?.() === 1;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

$('music').addEventListener('click', async () => {
  if (playing()) { player.pauseVideo(); return; }
  $('screening').hidden = false;
  await loadPlayer().then(() => player.playVideo(), () => {});
});

const doors = $('doors');
const behindDoors = [...document.body.children].filter((n) => n !== doors && n.tagName !== 'SCRIPT');

function openDoors() {
  if (!document.documentElement.classList.contains('doors-shut')) return;
  document.documentElement.classList.remove('doors-shut');
  for (const n of behindDoors) n.inert = false;
  sessionStorage.setItem('entered', '1');
  scrollTo(0, 0);
  $('entrance').focus({ preventScroll: true });
}

async function enter(withMusic) {
  $('doors-ask').hidden = true;
  $('doors-cut').focus();
  if (withMusic) {
    // Cut to the music, but never keep anyone waiting on YouTube.
    const started = playerReady.then(async () => {
      player.seekTo(SONG_START, true);
      player.playVideo();
      while (!playing()) await wait(30);
    }, () => {});
    await Promise.race([started, wait(3000)]);
  } else if (!withMusic) $('screening').hidden = true;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return openDoors();
  for (const name of ['God', 'shot-hand', 'Emperor', 'shot-throne', 'Doom']) {
    $('doors-cut').replaceChildren(name.startsWith('shot')
      ? el('div', { className: `shot ${name}` })
      : el('p', { className: 'card', textContent: name }));
    await wait(BEAT * 2);
  }
  openDoors();
}

if (document.documentElement.classList.contains('doors-shut')) {
  for (const n of behindDoors) n.inert = true;
  // Have the pictures ready before the first cut.
  for (const file of ['photos/secret-wars-3-coker.jpg', 'photos/secret-wars-4-second.jpg']) new Image().src = file;
  loadPlayer().catch(() => { $('enter').hidden = true; });
  $('enter').addEventListener('click', () => enter(true));
  $('enter-quiet').addEventListener('click', () => enter(false));
  // Skipping before choosing music goes in quietly. Skipping later keeps the song on.
  const skip = () => {
    if (!document.documentElement.classList.contains('doors-shut')) return;
    if (!$('doors-ask').hidden) $('screening').hidden = true;
    openDoors();
  };
  $('skip').addEventListener('click', skip);
  $('doors-cut').addEventListener('click', skip);
  window.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'Escape') skip(); });
}

// Always ask for the newest list, so an update never shows half old and half new.
fetch('data/items.json', { cache: 'no-cache' })
  .then((r) => { if (!r.ok) throw new Error(`items.json: ${r.status}`); return r.json(); })
  .then((data) => { items = data; buildFilters(); render(); showActiveFilter(); openFromHash(); })
  .catch((err) => {
    console.error(err);
    $('walls').replaceChildren(el('p', { className: 'empty', textContent: 'The collection did not load. Refresh the page to try again.' }));
  });
