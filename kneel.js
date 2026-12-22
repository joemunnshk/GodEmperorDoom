// Kneel before Doom: a visitor gives their name and gets a picture of their own plaque under his throne.
(() => {
  const DOMAINS = [
    ['Weirdworld', 'Magic everywhere. Maps are useless.'],
    ['Killville', 'The name is a warning.'],
    ['Bar Sinister', 'Most of your subjects are clones.'],
    ['Arachnia', 'Mind the webs.'],
    ['Limbo', 'The neighbours are demons.'],
    ['New Quack City', 'Yes, it is full of ducks.'],
    ['K’un-Lun', 'Every argument is settled by kung fu.'],
    ['the Deadlands', 'Your subjects are zombies.'],
    ['Greenland', 'Everyone here is a Hulk. Be polite.'],
    ['Egyptia', 'Bring sandals and a moon god.'],
    ['Technopolis', 'Nobody goes out without armour.'],
    ['Spider-Island', 'Your subjects prefer the ceiling.'],
    ['the Valley of Doom', 'It is always high noon.'],
    ['the Sentinel Territories', 'The robots are watching.'],
  ];
  const HOME = 'https://joemunnshk.github.io/GodEmperorDoom/';
  const $ = (id) => document.getElementById(id);
  const image = (src) => new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = src; });
  // The same name always gets the same land.
  const landFor = (name) => DOMAINS[[...name.toLowerCase()].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7) % DOMAINS.length];

  const gold = (c, x, y, w, h, stops) => {
    const g = c.createLinearGradient(x, y, x + w, y + h);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    return g;
  };
  const RAIL = ['#8a5a12', '#f0cb78', '#b47a1e', '#ffe7a8', '#a2670f', '#e2b357', '#8a5a12'];
  function fit(c, text, weight, size, family, width) {
    do { c.font = `${weight} ${size}px ${family}`; size -= 2; } while (c.measureText(text).width > width && size > 24);
  }

  async function draw(name, rank, land, line) {
    const [marble, throne] = await Promise.all([image('marble.webp?v=2'), image('photos/secret-wars-4-second.jpg'),
      ...['500 40px Cinzel', '600 40px "Cormorant Garamond"'].map((f) => document.fonts.load(f))]);
    const W = 1080, H = 1350;
    const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const c = canvas.getContext('2d');
    c.fillStyle = '#f6f5f9'; c.fillRect(0, 0, W, H);
    c.drawImage(marble, 0, 0, marble.width, marble.width * H / W, 0, 0, W, H);
    const glow = c.createRadialGradient(W / 2, 430, 100, W / 2, 430, 760);
    glow.addColorStop(0, 'rgba(255,214,140,.85)'); glow.addColorStop(1, 'rgba(255,236,200,0)');
    c.fillStyle = glow; c.fillRect(0, 0, W, H);
    const shadow = (blur, y) => { c.shadowColor = 'rgba(40,32,60,.45)'; c.shadowBlur = blur; c.shadowOffsetY = y; };
    const flat = () => { c.shadowColor = 'transparent'; c.shadowBlur = c.shadowOffsetY = 0; };
    // The painting
    const [fx, fy, fw, fh] = [170, 70, 740, 760];
    shadow(60, 34); c.fillStyle = gold(c, fx, fy, fw, fh, RAIL); c.fillRect(fx, fy, fw, fh); flat();
    c.fillStyle = '#fff'; c.fillRect(fx + 20, fy + 20, fw - 40, fh - 40);
    c.drawImage(throne, 232, 436, 536, 554, fx + 44, fy + 44, fw - 88, fh - 88);
    // The plaque
    const [px, py, pw, ph] = [110, 890, 860, 350];
    shadow(36, 20); c.fillStyle = gold(c, px, py, pw, ph, ['#714a0c', '#825a14', '#754d0e', '#825a14', '#6b460a']); c.fillRect(px, py, pw, ph); flat();
    c.strokeStyle = '#e6c67e'; c.lineWidth = 2;
    c.strokeRect(px + 16, py + 16, pw - 32, ph - 32); c.strokeRect(px + 23, py + 23, pw - 46, ph - 46);
    c.textAlign = 'center'; c.fillStyle = '#fbe9bd'; c.shadowColor = 'rgba(30,15,0,.8)'; c.shadowOffsetY = -2;
    fit(c, name, 600, 92, 'Cinzel', pw - 110); c.fillText(name, W / 2, py + 138);
    fit(c, `${rank} of ${land}`, 600, 58, '"Cormorant Garamond"', pw - 110); c.fillText(`${rank} of ${land}`, W / 2, py + 214);
    fit(c, line, 600, 40, '"Cormorant Garamond"', pw - 110); c.fillText(line, W / 2, py + 284);
    flat();
    c.fillStyle = '#57526a'; c.font = '600 32px "Cormorant Garamond"';
    c.fillText('By order of God Emperor Doom', W / 2, 1290);
    c.font = '600 27px "Cormorant Garamond"'; c.fillText('joemunnshk.github.io/GodEmperorDoom', W / 2, 1326);
    return canvas;
  }

  let made; // { blob, name, title }
  const dialog = $('kneel');
  const show = (part) => { for (const id of ['kneel-ask', 'kneel-result']) $(id).hidden = id !== part; };
  const open = () => { show('kneel-ask'); $('kneel-status').textContent = ''; dialog.showModal(); $('kneel-name').focus(); };
  for (const b of document.querySelectorAll('.open-kneel')) b.addEventListener('click', open);
  $('kneel-close').addEventListener('click', () => dialog.close());
  $('kneel-again').addEventListener('click', () => { show('kneel-ask'); $('kneel-name').select(); });
  // Typing "doom" as a name must not set off the easter egg.
  dialog.addEventListener('keydown', (e) => e.stopPropagation());

  $('kneel-ask').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('kneel-name').value.trim().replace(/\s+/g, ' ');
    if (!name) return;
    const rank = new FormData(e.target).get('rank');
    const [land, line] = landFor(name);
    const canvas = await draw(name, rank, land, line);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (made) URL.revokeObjectURL(made.url);
    made = { blob, url: URL.createObjectURL(blob), title: `${rank} of ${land}` };
    $('kneel-picture').alt = `A gold plaque under Doom’s throne: ${name}, ${rank} of ${land}. ${line}`;
    $('kneel-picture').src = made.url;
    $('kneel-save').href = made.url;
    $('kneel-status').textContent = '';
    show('kneel-result');
    dialog.scrollTop = 0;
    window.smokeBehind?.($('kneel-stage'), { from: 0.5, speed: 1 });
    $('kneel-share').focus({ preventScroll: true });
  });

  window.shareOrCopy = async (data, status) => {
    try {
      if (navigator.share && (!data.files || navigator.canShare?.(data))) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(data.url || HOME);
      status.textContent = data.files ? 'Link copied. Save the picture to post it with the link.' : 'Link copied.';
    } catch (err) { if (err.name !== 'AbortError') status.textContent = 'That did not work. Copy the address from your browser instead.'; }
  };
  $('kneel-share').addEventListener('click', () => window.shareOrCopy({
    files: [new File([made.blob], 'kneel-before-doom.png', { type: 'image/png' })],
    text: `Doom made me ${made.title}. ${HOME}`,
  }, $('kneel-status')));
})();
