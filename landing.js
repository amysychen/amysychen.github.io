// The hop: the ball bounces to the button you choose and leaves a dotted trail
const box = document.querySelector('.choices'), svg = box.querySelector('.trail');
const dots = svg.querySelector('g'), ball = svg.querySelector('.dot'), pills = [...box.querySelectorAll('.choice')];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Three shrinking bounces: [share of the trip, relative height, how far up or down it lands]
const LEVEL = [[0.49, 1, 0.49], [0.32, 0.62, 0.81], [0.19, 0.34, 1]];
const DOWN = [[0.42, 1, 0], [0.3, 0.62, 0], [0.28, 0.34, 1]]; // along the button, then off the edge
const UP = [[0.4, 1, 1], [0.35, 0.62, 1], [0.25, 0.34, 1]];   // up onto the button, then along it
let now, last, frame, wait;
// Where the ball rests on a button
const rest = p => ({
  x: p.offsetLeft + (p.matches('.resume') ? 62 : p.offsetWidth - (p.matches('.projects') ? 31 : 62)),
  y: p.offsetTop - 22
});
function plan(a, b) {
  const far = Math.hypot(b.x - a.x, b.y - a.y), top = Math.min(118, far * 0.2);
  const drop = b.y - a.y, arcs = a.slope || Math.abs(drop) < 20 ? LEVEL : drop > 0 ? DOWN : UP;
  const time = 700 + Math.min(900, far * 0.95), sum = arcs.reduce((s, r) => s + Math.sqrt(r[1]), 0);
  const at = ms => {
    let t = Math.min(ms / time, 1), from = 0, level = 0;
    for (const [w, h, land] of arcs) {
      const d = Math.sqrt(h) / sum;
      if (t <= d + 1e-9) {
        const k = t / d, go = from + w * k;
        return { x: a.x + (b.x - a.x) * go, y: a.y + drop * (level + (land - level) * k) - 4 * top * h * k * (1 - k) };
      }
      t -= d; from += w; level = land;
    }
    return b;
  };
  // one dot every 13px along the path
  const trail = []; let prev = at(0), run = 0;
  for (let ms = 4; ms <= time; ms += 4) {
    const p = at(ms); run += Math.hypot(p.x - prev.x, p.y - prev.y); prev = p;
    if (run >= 13) { trail.push([p.x, p.y, ms]); run = 0; }
  }
  return { at, time, trail };
}
function draw(p, ms) {
  now = p.at(ms);
  ball.setAttribute('cx', now.x); ball.setAttribute('cy', now.y);
  [...dots.children].forEach((d, i) => { d.style.opacity = p.trail[i][2] < ms - 30 ? 1 : 0; });
}
function hop(to, from, delay = 0, instant = still) {
  cancelAnimationFrame(frame); last = to;
  const p = plan(from || now, rest(to));
  dots.innerHTML = p.trail.map(d => `<circle cx="${d[0].toFixed(1)}" cy="${d[1].toFixed(1)}" r="2"/>`).join('');
  if (instant) return draw(p, p.time);
  const start = performance.now() + delay;
  const step = t => { const ms = Math.max(0, t - start); draw(p, ms); if (ms < p.time) frame = requestAnimationFrame(step); };
  draw(p, 0); frame = requestAnimationFrame(step);
}
// On arrival the ball hops across to Resume
function arrive(delay, instant) {
  const home = rest(pills[0]), stacked = pills[1].offsetLeft === pills[0].offsetLeft;
  hop(pills[0], stacked ? { x: box.offsetWidth + 10, y: home.y - 150, slope: true } : rest(pills[2]), delay, instant);
}
arrive(500);
pills.forEach(p => {
  const choose = () => { clearTimeout(wait); wait = setTimeout(() => { if (p !== last) hop(p); }, 70); };
  p.addEventListener('mouseenter', choose); p.addEventListener('focus', choose);
  p.addEventListener('mouseleave', () => clearTimeout(wait));
});
// If the layout changes size, put the ball and trail back in place
const layout = () => [box.offsetWidth, ...pills.map(p => p.offsetTop)].join();
let size = layout();
addEventListener('resize', () => { if (layout() !== size) { size = layout(); arrive(0, true); } });
