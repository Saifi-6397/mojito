const scene = document.querySelector('.scene');
const stage = document.querySelector('.stage');
const light = document.querySelector('.light');
const fill = document.querySelector('.fill');
const bubbleField = document.querySelector('.bubbles');
const chapters = [...document.querySelectorAll('.chapter')];
const steps = document.querySelector('.steps');
const links = [...steps.querySelectorAll('a')];
const narrow = matchMedia('(max-width: 720px)');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const art = (name) => document.getElementById('art-' + name);
const lemon = art('lemon');
const mint = art('mint');
const spoon = art('spoon');
const sugar = art('sugar');
const ice = [art('ice-1'), art('ice-2'), art('ice-3')];
const pitcher = art('pitcher');
const stream = art('stream');
const garnish = art('garnish');
const straw = art('straw');

const clamp = (n) => Math.min(1, Math.max(0, n));
const phase = (value, start, end) => clamp((value - start) / (end - start));
const mix = (from, to, t) => from + (to - from) * t;
const ease = (t) => t * t * (3 - 2 * t);
const envelope = (t, enter, full, fade, exit) =>
  ease(phase(t, enter, full)) * (1 - ease(phase(t, fade, exit)));

const bubbles = Array.from({ length: 24 }, (_, i) => {
  const dot = document.createElement('i');
  dot.className = 'bubble';
  dot.style.left = (8 + i * 37 % 84) + '%';
  dot.style.setProperty('--size', (1.5 + i % 5 * .7) + 'px');
  bubbleField.append(dot);
  return dot;
});

let geometry;
let lenis;
let lastY = NaN;
let rafId = 0;
let selected = -1;

function measure() {
  const glass = stage.getBoundingClientRect();
  const offsets = chapters.map((chapter) => chapter.offsetTop);
  offsets.push(chapters.at(-1).offsetTop + chapters.at(-1).offsetHeight);
  geometry = {
    viewport: window.innerHeight,
    width: glass.width,
    height: glass.height,
    sceneTop: scene.getBoundingClientRect().top + window.scrollY,
    sceneWidth: scene.clientWidth,
    sceneHeight: scene.offsetHeight,
    glowHeight: light.offsetHeight,
    offsets,
    sugarHeight: sugar.offsetHeight || glass.height * .22,
    streamHeight: stream.offsetHeight || glass.height * .24,
  };
  lastY = NaN;
}

function pose(element, x, y, scale, rotation, opacity = 1, layer = 7) {
  element.style.opacity = opacity;
  if (opacity === 0) return;
  element.style.transform =
    'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%) rotate(' + rotation + 'deg) scale(' + scale + ')';
  element.style.zIndex = layer;
}

function fall(element, progress, start, landing, geometry, opacity) {
  const { width: w, height: h } = geometry;
  const lift = ease(phase(progress, 0, .57));
  const drop = phase(progress, .57, 1);
  const gateY = -.01 * h;
  const x = mix(start.x, w * .5, lift) + w * (landing.x - .5) * ease(drop);
  const y = drop ? mix(gateY, h * landing.y, drop * drop) : mix(start.y, gateY, lift);
  const scale = mix(start.scale, landing.scale, ease(phase(progress, 0, .56)));
  pose(element, x, y, scale, mix(start.angle, landing.angle, ease(progress)),
    opacity, drop > .18 ? landing.layer : 7);
}

function render(scrollY) {
  if (scrollY === lastY) return;
  lastY = scrollY;
  const { viewport, width: w, height: h, sceneTop, sceneWidth, sceneHeight, glowHeight, offsets } = geometry;
  const scroll = scrollY - sceneTop;
  const local = (i) => (scroll - offsets[i]) / (offsets[i + 1] - offsets[i]);
  const active = offsets.slice(0, -1).findLastIndex((offset) => scroll + viewport * .15 >= offset);
  const step = Math.max(0, active);
  const inStage = scroll < sceneHeight - viewport * .58;
  if (steps.hidden === inStage) steps.hidden = !inStage;
  if (selected !== step) {
    links[selected]?.removeAttribute('aria-current');
    links[step].setAttribute('aria-current', 'step');
    selected = step;
  }

  const mobile = narrow.matches;
  const motionStep = Math.max(0, offsets.slice(0, -1).findLastIndex((offset) => scroll >= offset));
  const chapter = clamp(local(motionStep));
  const lift = (1 - Math.cos(2 * Math.PI * chapter)) * .5 * (mobile ? .085 : .13);
  const center = viewport * ((mobile ? .70 : .56) - lift);
  const releaseAt = sceneHeight - viewport * .94;
  const stageY = Math.max(0, Math.min(scroll, releaseAt)) + center - h * .5;

  stage.style.transform = 'translate3d(-50%,' + stageY + 'px,0)';
  light.style.transform = 'translate3d(-50%,' + (stageY + (h - glowHeight) * .5) + 'px,0)';

  const distance = sceneWidth * (mobile ? .28 : .29);
  const left = w * .5 - distance;
  const right = w * .5 + distance;
  const sideY = h * (mobile ? .49 : .46);
  const show = (i) => ease(phase(local(i), -.25, -.04));

  fall(lemon, phase(local(0), .13, .58), { x: left, y: sideY, scale: 1, angle: 0 },
    { x: .55, y: .74, scale: .39, angle: -14, layer: 1 }, geometry, 1);
  fall(mint, phase(local(1), .14, .57), { x: right, y: sideY, scale: 1, angle: 0 },
    { x: .45, y: .695, scale: .36, angle: 23, layer: 2 }, geometry, show(1));

  const sugarTime = local(2);
  const spoonIn = ease(phase(sugarTime, .14, .39));
  const spoonOut = ease(phase(sugarTime, .62, .83));
  const spoonNear = spoonIn * (1 - spoonOut);
  pose(spoon, mix(left, w * .30, spoonNear), mix(sideY, h * .015, spoonNear),
    mix(1, .52, spoonNear), 22 * spoonNear, show(2) * (1 - spoonOut));
  const fallingSugar = phase(sugarTime, .37, .72);
  pose(sugar, w * .5, h * mix(.12, .77, fallingSugar), .9, 0,
    envelope(sugarTime, .37, .46, .60, .72), fallingSugar > .35 ? 4 : 7);

  const sodaTime = local(4);
  const filling = ease(phase(sodaTime, .36, .72));
  const iceTime = local(3);
  ice.forEach((cube, i) => {
    fall(cube, phase(iceTime, .14 + .095 * i, .52 + .095 * i),
      { x: right + distance * (i - 1) * .20, y: sideY + h * (.05 - .095 * i), scale: 1 - i * .12, angle: (i - 1) * 19 },
      { x: i === 1 ? .60 : .43 + i * .027, y: .66 - i * .135 - filling * .12,
        scale: mobile ? .47 : .37, angle: i * 30 - 18, layer: 2 },
      geometry, show(3));
  });

  const pitcherIn = ease(phase(sodaTime, .12, .39));
  const pitcherOut = ease(phase(sodaTime, .72, .9));
  const pitcherNear = pitcherIn * (1 - pitcherOut);
  pose(pitcher, mix(left, w * .25, pitcherNear), mix(sideY, h * .06, pitcherNear),
    mix(1, .52, pitcherNear), 47 * pitcherNear, show(4) * (1 - pitcherOut));
  const streamTop = h * .048;
  const streamBottom = h * mix(.80, .21, filling);
  const streamLength = streamBottom - streamTop;
  stream.style.opacity = envelope(sodaTime, .33, .42, .69, .78);
  stream.style.zIndex = '4';
  stream.style.transform = 'translate3d(' + w * .51 + 'px,' + (streamTop + streamLength / 2) +
    'px,0) translate(-50%,-50%) scaleY(' + streamLength / geometry.streamHeight + ')';

  fill.style.transform = 'translateY(' + mix(101, 13, filling) + '%)';
  if (filling > 0) {
    bubbles.forEach((dot, i) => {
      const upward = (i * .173 + Math.max(0, sodaTime - .36) * 1.45) % 1;
      dot.style.transform = 'translate3d(' + Math.sin(upward * 7 + i) * 3 + 'px,' +
        (1 - upward) * h * .61 + 'px,0)';
      dot.style.opacity = Math.sin(upward * Math.PI) * .8;
    });
  }

  const garnishProgress = local(5);
  const garnishEnd = .64;
  const garnishTime = ease(phase(garnishProgress, .13, garnishEnd));
  pose(garnish, mix(right, w * .73, garnishTime), mix(sideY, h * .045, garnishTime),
    mix(1, .47, garnishTime), mix(0, -18, garnishTime), show(5), 8);
  const strawTime = ease(phase(garnishProgress, garnishEnd, .86));
  pose(straw, w * .42, h * mix(-.45, .40, strawTime), 1, -7,
    ease(phase(strawTime, 0, .35)), 4);
  stage.classList.add('ready');
}

function tick(time) {
  lenis?.raf(time);
  render(window.scrollY);
  rafId = requestAnimationFrame(tick);
}

function setupMotion() {
  cancelAnimationFrame(rafId);
  lenis?.destroy();
  lenis = undefined;
  if (reduceMotion.matches) {
    steps.hidden = true;
    return;
  }
  if (window.Lenis) {
    // The page and every sprite share the same scroll value. Avoid a second scrub delay.
    lenis = new window.Lenis({ autoRaf: false, smoothWheel: true, lerp: .12 });
  }
  measure();
  rafId = requestAnimationFrame(tick);
}

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (!lenis || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const target = document.querySelector(link.hash);
    if (!target) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    lenis.scrollTo(target, { duration: .85 });
  });
});

addEventListener('resize', measure);
addEventListener('pageshow', measure);
reduceMotion.addEventListener('change', setupMotion);
stream.addEventListener('load', measure);
sugar.addEventListener('load', measure);
setupMotion();




