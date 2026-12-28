const CATEGORIES = [
  ['stickers', 'Stickers'],
  ['comics', 'Comics/books'],
  ['cards', 'Cards'],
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
let category = 'cards';
if (location.search) history.replaceState(null, '', location.pathname + location.hash);

let shown = [];
let current = 0;
let viewing = shown; // the pieces Previous and Next step through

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
  b.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 8A5.5 5.5 0 1 1 11.6 3.8M13.5 1.8v3h-3"/></svg><span>Rotate</span>';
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

function openViewer(item, list) {
  if (!list && !shown.includes(item)) { category = 'all'; render(); }
  viewing = list || shown;
  current = viewing.indexOf(item);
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
    shareButton(item),
    el('p', { className: 'credit', textContent: `Photo: ${item.credit}` })].filter(Boolean));
  $('prev').disabled = $('next').disabled = viewing.length < 2;
  if (!$('viewer').open) $('viewer').showModal();
  $('viewer').scrollTop = 0;
  history.replaceState(null, '', `#${item.id}`);
}
const step = (by) => openViewer(viewing[(current + by + viewing.length) % viewing.length], viewing);

function shareButton(item) {
  const said = el('p', { className: 'said', role: 'status' });
  const b = el('button', { type: 'button', className: 'plain-button share-piece', textContent: 'Share this piece' });
  b.addEventListener('click', () => window.shareOrCopy({ title: item.name, text: item.short || item.note, url: `${location.origin}${location.pathname}#${item.id}` }, said));
  return el('div', {}, b, said);
}

// The five pieces for someone who only knows the film. The comic's ending stays shut until asked for.
const STORY = [
  ['secret-wars-2-second', 'The end of everything', 'Every universe is dying. Doom saves what he can and builds a new world, Battleworld. Look for his mask in the storm.'],
  ['secret-wars-3-coker', 'He takes a family', 'Susan Storm was married to Reed Richards of the Fantastic Four. Here she is Doom’s wife.'],
  ['secret-wars-4-second', 'A god on his throne', 'He rules every land on Battleworld, and its people pray to him.'],
  ['flairium-ft-48', 'He beats Thanos', 'Thanos calls him a pretender and loses his skull and spine.'],
  ['secret-wars-9', 'The last fight', 'Reed Richards comes to end his rule.', 'Reed wins. He brings the universes back and heals Doom’s scarred face.'],
];
function buildStory() {
  const pieces = STORY.map(([id]) => items.find((i) => i.id === id));
  $('story').replaceChildren(...STORY.map(([, title, line, ending], i) => {
    const frame = el('button', { type: 'button', className: 'frame', onclick: () => openViewer(pieces[i], pieces) }, photo(pieces[i].photos[0], true));
    frame.setAttribute('aria-label', `View ${pieces[i].name}`);
    return el('li', { inert: true }, frame, el('h3', { textContent: title }), el('div', {}, el('p', { textContent: line }),
      ending && el('details', { className: 'ending' }, el('summary', { textContent: 'How it ends (spoiler)' }), el('p', { textContent: ending }))));
  }));
  $('read-link').href = EBAY_SEARCH('Secret Wars Hickman Ribic TPB');
}

// The story stays under blank canvases until someone asks for it, because the comic may give the next film away.
function unveil() {
  const story = $('story');
  if (!story.classList.contains('veiled') || !story.children.length) return;
  story.classList.replace('veiled', 'unveiled');
  for (const li of story.children) li.inert = false;
  $('unveil').hidden = $('story-warning').hidden = true;
  story.querySelector('.frame').focus({ preventScroll: true });
}
$('unveil').addEventListener('click', unveil);
$('story').addEventListener('click', unveil);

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
  $('piece-count').textContent = items.length + ' ';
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
      render();
    });
    return b;
  }));
}

$('foot-disclosure').textContent = EBAY_DISCLOSURE;
$('vinyl-link').href = EBAY_SEARCH('Madvillain All Caps vinyl');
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
$('viewer').addEventListener('close', () => history.replaceState(null, '', location.pathname));
$('viewer').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') step(-1);
  if (e.key === 'ArrowRight') step(1);
});
window.addEventListener('hashchange', openFromHash);

// Easter egg: type "doom" anywhere, or press the line in the footer.
let typed = '';
let eggTimer = 0;
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.key.length !== 1) return;
  typed = (typed + e.key.toLowerCase()).slice(-4);
  if (typed === 'doom') speakHisName();
});
$('summons').addEventListener('click', speakHisName);
function speakHisName() {
  typed = '';
  if (eggTimer) return;
  const crumbles = window.canCrumble?.();
  $('egg').style.setProperty('--egg-time', crumbles ? '5.6s' : '4s');
  $('egg').showPopover();
  window.smokeBehind?.($('egg'), { from: 0.45, speed: crumbles ? 0.88 : 1.15 });
  if (crumbles) setTimeout(() => window.crumble($('egg'), document.querySelector('.egg-word')), 2300);
  eggTimer = setTimeout(() => { $('egg').hidePopover(); $('egg').classList.remove('crumbling'); eggTimer = 0; }, crumbles ? 5600 : 4000);
}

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
            $('music').classList.toggle('playing', on);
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

// Doom's card starts the song along with his magic, from the beat drop the first time. It never stops it.
// The player loads when a pointer or the keyboard reaches the card, as browsers only allow sound soon after a click.
for (const type of ['pointerenter', 'focus']) $('summon').addEventListener(type, () => loadPlayer().catch(() => {}));
$('summon').addEventListener('click', () => {
  loadPlayer().then(() => {
    if (playing()) return;
    $('screening').hidden = false;
    if (player.getCurrentTime() < SONG_START) player.seekTo(SONG_START, true);
    player.playVideo();
  }, () => {});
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

let opening = 0; // goes up whenever an opening starts or is skipped, so an old one knows to stop

async function enter(withMusic) {
  const run = ++opening;
  $('doors-ask').hidden = true;
  window.prepareSmoke?.();
  $('doors-cut').focus();
  if (withMusic) {
    $('screening').hidden = false;
    // Cut to the music, but never keep anyone waiting on YouTube.
    const started = playerReady.then(async () => {
      player.seekTo(SONG_START, true);
      player.playVideo();
      while (!playing()) await wait(30);
    }, () => {});
    await Promise.race([started, wait(3000)]);
    if (run !== opening) return;
  } else if (!withMusic) $('screening').hidden = true;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return openDoors();
  window.prepareMagic?.();
  for (const name of ['God', 'shot-hand', 'Emperor', 'shot-throne', 'Doom']) {
    $('doors-cut').replaceChildren(name.startsWith('shot')
      ? el('div', { className: `shot ${name}` })
      : el('p', { className: 'card', textContent: name }));
    // His power wakes on the last title, just before the marble.
    if (name === 'Doom') window.smokeBehind?.($('doors-cut'), { from: 0.6, speed: 1.6 });
    await wait(BEAT * 2);
    if (run !== opening) return;
  }
  // The gallery appears with his magic at full strength, then settles into white and gold. Skipping goes straight in.
  await Promise.race([window.castMagic?.(1.3), wait(600)]);
  if (run === opening) openDoors();
}

function shutDoors() {
  opening++;
  document.documentElement.classList.add('doors-shut');
  for (const n of behindDoors) n.inert = true;
  $('doors-cut').replaceChildren();
  $('doors-ask').hidden = false;
  // Have the pictures ready before the first cut.
  for (const file of ['photos/secret-wars-3-coker.jpg', 'photos/secret-wars-4-second.jpg']) new Image().src = file;
  loadPlayer().catch(() => { $('enter').hidden = true; });
}
// Skipping before choosing music goes in quietly. Skipping later keeps the song on.
function skip() {
  if (!document.documentElement.classList.contains('doors-shut')) return;
  opening++;
  if (!$('doors-ask').hidden) $('screening').hidden = true;
  openDoors();
}
$('enter').addEventListener('click', () => enter(true));
$('enter-quiet').addEventListener('click', () => enter(false));
$('skip').addEventListener('click', skip);
$('doors-cut').addEventListener('click', skip);
window.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'Escape') skip(); });
if (document.documentElement.classList.contains('doors-shut')) shutDoors();

// Replaying starts from the black screen, so music is always a fresh choice.
$('replay').addEventListener('click', () => {
  if (player?.pauseVideo) player.pauseVideo();
  shutDoors();
  ($('enter').hidden ? $('enter-quiet') : $('enter')).focus();
});

// Always ask for the newest list, so an update never shows half old and half new.
fetch('data/items.json', { cache: 'no-cache' })
  .then((r) => { if (!r.ok) throw new Error(`items.json: ${r.status}`); return r.json(); })
  .then((data) => {
    items = data;
    buildFilters();
    render();
    buildStory();
    // The story moves down when the gallery fills in above it.
    if (location.hash === '#start') $('start').scrollIntoView();
    else openFromHash();
  })
  .catch((err) => {
    console.error(err);
    $('walls').replaceChildren(el('p', { className: 'empty', textContent: 'The collection did not load. Refresh the page to try again.' }));
  });
