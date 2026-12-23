// Click the card in the entrance: the gallery lights drop, green fire gathers in Doom's open hand,
// emerald smoke rolls out, and the veins in the marble wake up green.
(() => {
  const HAND = [0.225, 0.324]; // where things sit in the photo, across and down
  const EYES = [[0.47, 0.295], [0.55, 0.298]];
  const CAST = 5.2; // seconds
  const $ = (id) => document.getElementById(id);
  const entrance = $('entrance');
  const photo = $('summon').querySelector('img');

  const marble = new Image();
  marble.src = 'marble.webp?v=2';

  const VERTEX = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }';
  const FRAGMENT = `
precision highp float;
uniform vec2 size;      // the entrance, in CSS pixels
uniform float density;  // canvas pixels per CSS pixel
uniform vec2 hand, eyeA, eyeB;
uniform float card, t, front, slab, slabRatio, thick, heat;
uniform sampler2D marble;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0, amp = 0.5;
  for (int i = 0; i < 5; i++) { sum += amp * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; amp *= 0.5; }
  return sum;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, size.y * density - gl_FragCoord.y) / density;
  vec2 p = (px - hand) / card;
  float r = length(p);

  float lights = smoothstep(0.0, 0.7, t) * (1.0 - smoothstep(3.6, 5.2, t)); // how far the room has dimmed
  float gather = smoothstep(0.1, 0.9, t) * (1.0 - smoothstep(2.6, 4.4, t));
  float out_ = max(t - 0.6, 0.0);
  float reach = 4.2 * (1.0 - exp(-0.95 * out_));
  float settle = 1.0 - smoothstep(2.7, 4.7, t);

  // Smoke folded through itself twice, drifting out from the hand and up.
  vec2 q = p * 1.25 - normalize(p + 1e-4) * out_ * 0.42 + vec2(0.0, out_ * 0.16);
  vec2 w = vec2(fbm(q + vec2(0.0, t * 0.16)), fbm(q + vec2(5.2, 1.3) - t * 0.12));
  vec2 v = vec2(fbm(q + 2.6 * w + vec2(1.7, 9.2)), fbm(q + 2.6 * w + vec2(8.3, 2.8)));
  float body = fbm(q + 2.4 * v);
  float edge = 1.0 - smoothstep(reach * 0.3, reach, r + (w.x - 0.5) * 1.3);
  float smoke = smoothstep(0.33, 0.6, body) * edge * settle;
  float fold = pow(smoothstep(0.42, 0.66, body) * smoothstep(0.36, 0.62, v.x), 1.4) * edge * settle;
  float near = exp(-r * 1.15);

  vec3 deep = vec3(0.004, 0.11, 0.06), emerald = vec3(0.03, 0.56, 0.29), hot = vec3(0.62, 1.0, 0.78);
  vec3 smokeColour = mix(deep, emerald, smoothstep(0.2, 1.1, smoke * body * 1.5 + near * 0.45));
  smokeColour = mix(smokeColour, hot, clamp(fold * (0.3 + near * 0.9), 0.0, 1.0));

  vec3 colour; float alpha;
  float foot = 1.0 - smoothstep(size.y * 0.985, size.y, px.y); // the dark fades out before the gallery starts
  if (front < 0.5) {
    vec3 room = mix(vec3(0.012, 0.035, 0.028), vec3(0.02, 0.17, 0.1), exp(-r * 0.85) * gather);
    colour = room; alpha = lights * 0.93 * foot;
    colour *= alpha;

    // The same marble, read back, so its veins can carry the light.
    vec2 uv = vec2((px.x - (size.x - slab) * 0.5) / slab, fract(px.y / (slab * slabRatio)));
    vec3 stone = texture2D(marble, uv).rgb;
    float vein = smoothstep(0.05, 0.22, 0.93 - dot(stone, vec3(0.3, 0.59, 0.11))) + smoothstep(0.06, 0.25, stone.r - stone.b);
    float wave = smoothstep(0.0, 0.9, out_ * 2.1 - r + (w.y - 0.5) * 0.6);
    float pulse = 0.55 + 0.45 * exp(-2.0 * abs(out_ * 2.1 - r - 0.5));
    vec3 lit = mix(emerald, hot, 0.3 * pulse) * min(vein, 1.0) * wave * pulse * settle * foot;
    colour += lit * 1.25; alpha = max(alpha, max(lit.g, 0.0) * 0.6);

    float a = smoke * 0.88 * foot;
    colour = colour * (1.0 - a) + smokeColour * a; alpha = alpha + a * (1.0 - alpha);
  } else {
    float a = smoke * foot * thick * smoothstep(0.12, 0.8, r + 0.25 * body);
    colour = smokeColour * a; alpha = a;

    // Green fire churning in the palm: bright veins around dark pockets, licking up off the fingers.
    vec3 light = vec3(0.0);
    vec3 vivid = vec3(0.07, 0.86, 0.22);
    if (heat > 0.5) {
      float flicker = 0.9 + 0.1 * noise(vec2(t * 7.0, 3.0));
      vec2 u = p * 30.0 + vec2(0.0, t * 2.8);
      u += 2.4 * (vec2(noise(u * 0.55 + t * 0.9), noise(u * 0.55 + 7.0 - t * 0.8)) - 0.5);
      float veins = 0.55 * (1.0 - abs(2.0 * noise(u) - 1.0)) + 0.45 * (1.0 - abs(2.0 * noise(u * 1.9 + 3.0) - 1.0));
      veins = pow(veins, 2.6);
      float tongue = length(p * vec2(1.0, p.y < 0.0 ? 0.6 : 1.2)) + (noise(u * 0.3 + 11.0) - 0.5) * 0.13;
      float fire = (1.0 - smoothstep(0.035, 0.125, tongue)) * gather * flicker;
      float blaze = veins * (0.6 + 0.9 * exp(-r * r * 260.0)) + 0.24 * exp(-r * r * 420.0);
      vec3 flame = mix(vec3(0.0, 0.17, 0.05), vivid, smoothstep(0.05, 0.55, blaze));
      flame = mix(flame, vec3(0.94, 1.0, 0.7), smoothstep(0.58, 1.08, blaze));
      float fa = fire * clamp(0.5 + blaze * 1.5, 0.0, 1.0);
      colour = colour * (1.0 - fa) + flame * fa; alpha = fa + alpha * (1.0 - fa);

      float rays = pow(noise(vec2(atan(p.y, p.x) * 3.2, t * 0.35)), 3.0) * exp(-r * 1.9) * smoothstep(0.05, 0.3, r);
      light += (vivid * 0.42 * exp(-r * 8.0) + emerald * (0.36 * exp(-r * 4.2) + rays * 0.7)) * gather * flicker;
    }

    light += emerald * 0.3 * exp(-r * 1.1) * gather * (1.0 - heat); // with no palm in shot, the air itself glows

    float eyes = exp(-dot(px - eyeA, px - eyeA) / (card * card) * 2600.0) + exp(-dot(px - eyeB, px - eyeB) / (card * card) * 2600.0);
    light += mix(emerald, hot, 0.65) * eyes * gather;

    // Embers on the air. A few hang close to the lens, big and soft.
    for (int i = 0; i < 34; i++) {
      float n = float(i);
      float a1 = hash(vec2(n, 1.7)) * 6.2832, s = hash(vec2(n, 4.1)), k = hash(vec2(n, 8.3));
      float age = out_ - k * 1.1;
      if (age <= 0.0) continue;
      float far = (0.25 + 2.3 * s) * (1.0 - exp(-0.8 * age));
      vec2 e = vec2(cos(a1), sin(a1)) * far + vec2(0.07 * sin(age * 1.4 + n), -0.1 * age - 0.03 * sin(age * 2.0 + n * 2.0));
      float lens = step(0.82, hash(vec2(n, 6.6)));
      float rad = mix(0.004 + 0.007 * k, 0.03 + 0.035 * k, lens);
      float d = length(p - e);
      float glow = mix(exp(-d * d / (rad * rad)) + 0.18 * exp(-d / (rad * 3.2)), 0.2 * (1.0 - smoothstep(rad * 0.82, rad, d)), lens);
      light += mix(emerald * 1.3, hot, mix(0.65, 0.1, lens)) * glow * smoothstep(0.0, 0.3, age) * settle * (0.65 + 0.35 * sin(age * 5.0 + n * 3.0));
    }
    float la = clamp(max(light.r, max(light.g, light.b)), 0.0, 1.0);
    light = min(light, vec3(1.0));
    colour = colour * (1.0 - la) + light; alpha = la + alpha * (1.0 - la);

    // Dark flecks breaking away from the hand, as if it were coming apart.
    if (heat > 0.5) for (int i = 0; i < 30; i++) {
      float n = float(i) + 60.0;
      float k = hash(vec2(n, 3.3)), s = hash(vec2(n, 9.1)), life = 1.1 + 0.9 * s;
      float age = t - 0.5 - k * 1.6;
      if (age <= 0.0) continue;
      age = mod(age, life);
      float turn = mix(2.6, 4.9, hash(vec2(n, 5.7))); // left and up, away from his face
      vec2 e = vec2(cos(turn), sin(turn)) * (0.05 + 0.13 * s * age + 0.05 * age) + vec2(0.012 * sin(age * 3.0 + n), -0.045 * age * age);
      float rad = (0.003 + 0.0055 * k * k) * (1.0 - 0.6 * age / life);
      vec2 o = p - e; o += 0.12 * rad * sin(o.yx / rad * 1.6 + n);
      float speck = (1.0 - smoothstep(rad * 0.45, rad * 1.15, length(o))) * smoothstep(0.0, 0.15, age) * (1.0 - smoothstep(life * 0.7, life, age)) * gather * 0.8;
      colour = colour * (1.0 - speck) + vec3(0.01, 0.08, 0.04) * speck; alpha = speck + alpha * (1.0 - speck);
    }
  }
  colour += (hash(gl_FragCoord.xy + t) - 0.5) / 255.0 * alpha; // no banding in the dark
  gl_FragColor = vec4(clamp(colour, 0.0, 1.0), clamp(alpha, 0.0, 1.0));
}`;

  function layer(canvas, front) {
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(shader)); return null; }
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    if (!front) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, marble);
    const at = (name) => gl.getUniformLocation(program, name);
    gl.uniform1f(at('front'), front);
    return {
      measure(set) {
        canvas.width = Math.round(set.size[0] * set.density);
        canvas.height = Math.round(set.size[1] * set.density);
        gl.viewport(0, 0, canvas.width, canvas.height);
        for (const [name, value] of Object.entries(set)) Array.isArray(value) ? gl.uniform2f(at(name), ...value) : gl.uniform1f(at(name), value);
      },
      draw(t) { gl.uniform1f(at('t'), t); gl.drawArrays(gl.TRIANGLES, 0, 3); },
      clear() { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); },
    };
  }

  function measure() {
    const box = entrance.getBoundingClientRect();
    const card = photo.getBoundingClientRect();
    const at = ([x, y]) => [card.left - box.left + card.width * x, card.top - box.top + card.height * y];
    const slab = Math.max(box.width, 1500); // matches --marble in styles.css
    return {
      size: [box.width, box.height],
      // Smoke is soft, so it is drawn small and scaled up. That keeps it smooth on slower machines.
      density: Math.min(1, Math.sqrt(700000 / (box.width * box.height))),
      hand: at(HAND), eyeA: at(EYES[0]), eyeB: at(EYES[1]), card: card.width, thick: 0.5, heat: 1, slab, slabRatio: marble.naturalHeight / marble.naturalWidth,
    };
  }

  // Built when a pointer or the keyboard first reaches the card, so the click itself never waits.
  let ready;
  const prepare = () => (ready ??= (async () => {
    await marble.decode().catch(() => {});
    if (!marble.naturalWidth) return null;
    const layers = [layer($('magic-back'), 0), layer($('magic-front'), 1)];
    if (layers.includes(null)) return null;
    for (const l of layers) { l.measure(measure()); l.draw(0); l.clear(); }
    return layers;
  })());
  for (const type of ['pointerenter', 'pointerdown', 'focus']) $('summon').addEventListener(type, () => { if (!casting && !matchMedia('(prefers-reduced-motion: reduce)').matches) prepare(); });

  // Hovering lifts the frame a little. Hold it wherever it is for the whole cast, so the green stays on his eyes and hand.
  function hold(still) {
    const { style } = $('summon');
    style.transform = still ? getComputedStyle($('summon')).transform : '';
    style.transition = still ? 'none' : '';
  }

  let casting = false;
  // `from` starts partway through, so the opening can hand over to a room that is already dark.
  async function cast(from = 0) {
    if (casting) return;
    casting = true;
    const layers = matchMedia('(prefers-reduced-motion: reduce)').matches ? null : await prepare();
    hold(true);
    const set = layers && measure();
    for (const l of layers || []) l.measure(set);
    entrance.style.setProperty('--cast-from', `${-from}s`);
    let started;
    const first = new Promise((resolve) => { started = resolve; });
    let start;
    const frame = (now) => {
      if (start === undefined) { start = now; entrance.classList.add(layers ? 'cast' : 'cast-still'); }
      const t = from + (now - start) / 1000;
      if (t >= CAST) {
        for (const l of layers || []) l.clear();
        entrance.classList.remove('cast', 'cast-still');
        hold(false);
        casting = false;
        return;
      }
      for (const l of layers || []) l.draw(t);
      started();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    return first;
  }
  $('summon').addEventListener('click', () => cast());
  window.prepareMagic = prepare;
  window.castMagic = cast;

  // The same smoke for the dark screens: behind the last title of the opening, and behind the typed "doom".
  // One canvas moves between them. `from` and `speed` pick the stretch of the cast that plays.
  const veil = Object.assign(document.createElement('canvas'), { className: 'veil' });
  veil.setAttribute('aria-hidden', 'true');
  let veilLayer;
  let playing = 0;
  window.prepareSmoke = () => (veilLayer ??= layer(veil, 1) || false);
  window.smokeBehind = (parent, { from, speed }) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !window.prepareSmoke()) return;
    parent.prepend(veil);
    const [w, h] = [veil.clientWidth, veil.clientHeight];
    veilLayer.measure({
      size: [w, h], density: Math.min(1, Math.sqrt(700000 / (w * h))), hand: [w / 2, h / 2], eyeA: [-9999, 0], eyeB: [-9999, 0],
      card: Math.min(w * 0.45, h * 0.5), thick: 0.95, heat: 0.12, slab: 1, slabRatio: 1,
    });
    const run = ++playing;
    let start;
    const frame = (now) => {
      start ??= now;
      const t = from + ((now - start) / 1000) * speed;
      if (run !== playing) return;
      if (t >= CAST || !veil.clientWidth) { veilLayer.clear(); veil.remove(); return; }
      veilLayer.draw(t);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };
})();
