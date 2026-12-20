// The end of the typed "doom": green fire creeps over the gold letters and they crumble into embers.
// The letters are copied onto a canvas in the same place and the same gold, then burned away.
(() => {
  const BURN = `
precision highp float;
uniform vec2 size;   // the screen, in CSS pixels
uniform vec4 word;   // left, top, width, height of the lettering
uniform float t;     // seconds since the burning began
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// The second at which each point of the lettering gives way.
float burn(vec2 px) {
  vec2 n = (px - word.xy) / word.w;
  float f = 0.56 * noise(n * 3.2 + 4.0) + 0.28 * noise(n * 8.5) + 0.16 * noise(n * 24.0);
  return 0.35 + 1.15 * f + 0.5 * (px.x - word.x) / word.z;
}`;
  const PROGRAMS = {
    letters: [`${BURN}
attribute vec3 a; varying vec2 px;
void main() { px = (a.xy * 0.5 + 0.5) * size; px.y = size.y - px.y; gl_Position = vec4(a.xy, 0.0, 1.0); }`, `${BURN}
uniform sampler2D gold; varying vec2 px;
void main() {
  vec4 letter = texture2D(gold, px / size);
  if (letter.a < 0.004) discard;
  float left = burn(px) - t;
  if (left <= 0.0) discard;
  vec3 colour = letter.rgb;
  float veins = pow(1.0 - abs(2.0 * noise((px - word.xy) / word.w * 14.0 + vec2(0.0, t * 0.8)) - 1.0), 4.0);
  float creep = 1.0 - smoothstep(0.08, 0.62, left);
  colour = mix(colour, vec3(0.02, 0.3, 0.11) * letter.a, creep * 0.75);
  colour += vec3(0.07, 0.86, 0.24) * veins * creep * letter.a;
  float rim = 1.0 - smoothstep(0.0, 0.085, left);
  colour = mix(colour, mix(vec3(0.1, 0.95, 0.3), vec3(0.94, 1.0, 0.72), rim) * letter.a, rim);
  gl_FragColor = vec4(min(colour, vec3(1.0)), letter.a);
}`],
    embers: [`${BURN}
attribute vec3 a; uniform float density; varying vec4 tint; varying float soft;
void main() {
  float s = a.z, k = fract(s * 37.0), life = 0.7 + 1.1 * k;
  float age = t - burn(a.xy);
  if (age <= 0.0 || age >= life) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); gl_PointSize = 0.0; return; }
  float falls = step(0.8, fract(s * 91.0)); // a fifth of it drops as crumbs, the rest goes up as embers
  vec2 q = a.xy / word.w * 2.2;
  vec2 air = vec2(noise(q + vec2(t * 0.7, 3.0)), noise(q + vec2(8.0, t * 0.7))) - 0.5;
  vec2 move = mix(vec2(0.16 * age, -(0.16 + 0.34 * k) * age) + air * 0.75 * age, vec2(0.05 * sin(s * 50.0) * age, 0.75 * age * age), falls);
  float way = fract(s * 173.0) * 6.2832;
  move += vec2(cos(way), sin(way)) * (0.05 + 0.3 * fract(s * 291.0)) * age * mix(1.0, 0.35, falls);
  vec2 p = a.xy + move * word.w;
  float fade = 1.0 - smoothstep(life * 0.45, life, age);
  float hot = 1.0 - smoothstep(0.0, 0.35, age);
  vec3 green = mix(vec3(0.03, 0.56, 0.24), vec3(0.16, 0.98, 0.4), fade);
  vec3 c = mix(green, vec3(0.94, 1.0, 0.72), hot * 0.8);
  c = mix(c, mix(vec3(0.05, 0.3, 0.12), vec3(0.85, 0.66, 0.26), hot), falls * 0.8);
  tint = vec4(c, fade); soft = 1.0 - falls;
  gl_PointSize = (1.6 + 4.6 * k * k) * (1.0 - 0.45 * age / life) * max(word.w / 260.0, 0.6) * density * mix(0.75, 1.7, soft);
  gl_Position = vec4(p.x / size.x * 2.0 - 1.0, 1.0 - p.y / size.y * 2.0, 0.0, 1.0);
}`, `precision highp float; varying vec4 tint; varying float soft;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = mix(1.0 - smoothstep(0.7, 1.0, d), exp(-d * d * 7.0) + 0.3 * max(1.0 - d, 0.0), soft) * tint.a;
  gl_FragColor = vec4(tint.rgb * a, a * mix(1.0, 0.55, soft));
}`],
  };
  const LAST = 3.6; // seconds until the last ember is out

  const canvas = Object.assign(document.createElement('canvas'), { className: 'ash' });
  canvas.setAttribute('aria-hidden', 'true');
  let gl, programs, quad, dust, texture;

  function build() {
    gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return false;
    programs = {};
    for (const [name, sources] of Object.entries(PROGRAMS)) {
      const program = gl.createProgram();
      sources.forEach((source, i) => {
        const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
        gl.attachShader(program, shader);
      });
      gl.bindAttribLocation(program, 0, 'a');
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
      programs[name] = program;
    }
    quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), gl.STATIC_DRAW);
    dust = gl.createBuffer();
    texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.enableVertexAttribArray(0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return true;
  }

  // The same letters in the same gold as .egg-word .foil.
  function copyLetters(spans, width, height) {
    const sheet = Object.assign(document.createElement('canvas'), { width, height });
    const ctx = sheet.getContext('2d');
    const k = width / innerWidth;
    ctx.scale(k, k);
    for (const span of spans) {
      const box = span.getBoundingClientRect();
      const style = getComputedStyle(span);
      ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ctx.measureText('D');
      const [w, h] = [box.width * 2.6, box.height]; // background-size 260% 100%, placed at 30%
      const [cx, cy] = [box.left - box.width * 0.48 + w / 2, box.top + h / 2];
      const [dx, dy] = [Math.sin(105 * Math.PI / 180), -Math.cos(105 * Math.PI / 180)];
      const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
      const gold = ctx.createLinearGradient(cx - dx * half, cy - dy * half, cx + dx * half, cy + dy * half);
      for (const [stop, colour] of [[0, '#b67a1c'], [0.3, '#ffe7a8'], [0.52, '#d99a34'], [0.7, '#fff0c4'], [1, '#b67a1c']]) gold.addColorStop(stop, colour);
      ctx.fillStyle = gold;
      ctx.fillText(span.textContent, box.left, box.top + h / 2 + (up - down) / 2);
    }
    return sheet;
  }

  function scatter(sheet, count) {
    const small = Object.assign(document.createElement('canvas'), { width: 480, height: Math.round(480 * innerHeight / innerWidth) });
    const ctx = small.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(sheet, 0, 0, small.width, small.height);
    const { data } = ctx.getImageData(0, 0, small.width, small.height);
    const inked = [];
    for (let i = 3; i < data.length; i += 4) if (data[i] > 110) inked.push((i - 3) / 4);
    const points = new Float32Array(inked.length ? count * 3 : 0);
    const scale = innerWidth / small.width;
    for (let i = 0; i < points.length; i += 3) {
      const at = inked[Math.floor(Math.random() * inked.length)];
      points[i] = (at % small.width + Math.random()) * scale;
      points[i + 1] = (Math.floor(at / small.width) + Math.random()) * scale;
      points[i + 2] = Math.random();
    }
    return points;
  }

  // False when it cannot run, so the screen just fades as a plain one.
  window.canCrumble = () => !matchMedia('(prefers-reduced-motion: reduce)').matches && (programs ? Object.keys(programs).length === 2 : build());
  window.crumble = (screen, word) => {
    const spans = [...word.children];
    const density = Math.min(devicePixelRatio, Math.sqrt(2600000 / (innerWidth * innerHeight)));
    canvas.width = Math.round(innerWidth * density);
    canvas.height = Math.round(innerHeight * density);
    const sheet = copyLetters(spans, canvas.width, canvas.height);
    const points = scatter(sheet, innerWidth < 700 ? 3200 : 6500);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.bindBuffer(gl.ARRAY_BUFFER, dust);
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const [first, last] = [spans[0].getBoundingClientRect(), spans.at(-1).getBoundingClientRect()];
    for (const program of Object.values(programs)) {
      gl.useProgram(program);
      gl.uniform2f(gl.getUniformLocation(program, 'size'), innerWidth, innerHeight);
      gl.uniform4f(gl.getUniformLocation(program, 'word'), first.left, first.top, last.right - first.left, first.height);
      gl.uniform1f(gl.getUniformLocation(program, 'density'), density);
    }
    const draw = (t) => {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (const [name, buffer, mode, count] of [['letters', quad, gl.TRIANGLES, 3], ['embers', dust, gl.POINTS, points.length / 3]]) {
        gl.useProgram(programs[name]);
        gl.uniform1f(gl.getUniformLocation(programs[name], 't'), t);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(mode, 0, count);
      }
    };
    draw(0);
    screen.append(canvas);
    screen.classList.add('crumbling');
    let start;
    const frame = (now) => {
      start ??= now;
      const t = (now - start) / 1000;
      if (t >= LAST || !canvas.clientWidth) { canvas.remove(); return; }
      draw(t);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };
})();
