import { Lab } from './lab';
import { stations, type Fit, type Molecule } from './puzzles';
import { loadGameArt } from './game-art';
import './style.css';

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = [
  '<main class="game" data-chapter="0" aria-busy="true">',
  '  <header class="hud">',
  '    <div class="brand"><span class="brand-spark" aria-hidden="true">✦</span><span>Molecule<br>Makers</span></div>',
  '    <ol class="trail" aria-label="Adventure progress"></ol>',
  '    <nav class="tools" aria-label="Game settings">',
  '      <button type="button" id="together" aria-label="Play together" aria-pressed="false" disabled><span aria-hidden="true">♡</span><b>Together</b></button>',
  '      <button type="button" id="sound" aria-label="Sound" aria-pressed="true" disabled><span aria-hidden="true">♪</span></button>',
  '      <button type="button" id="about" aria-label="About this world" disabled>?</button>',
  '    </nav>',
  '  </header>',
  '  <section class="mission" aria-labelledby="chapter-title">',
  '    <h1 id="chapter-title" tabindex="-1">Molecule Makers</h1>',
  '    <p id="story">Waking up Lumi…</p>',
  '  </section>',
  '  <div class="scene">',
  '    <span class="anchor" data-testid="piece-anchor"></span>',
  '    <span class="anchor" data-testid="pocket-anchor"></span>',
  '    <span class="anchor" data-testid="home-anchor"></span>',
  '    <div class="demo-path" aria-hidden="true" hidden></div>',
  '    <div class="drag-demo" data-testid="drag-demo" aria-hidden="true" hidden><span>☝</span></div>',
  '    <p id="keyboard-help" class="visually-hidden">Arrow keys move the molecule. Space flips it. Enter drops it.</p>',
  '    <p class="webgl-message" hidden>Open Lumi’s world in a browser with WebGL 2 enabled.</p>',
  '  </div>',
  '  <section class="dock" aria-label="Puzzle actions">',
  '    <p id="feedback" role="status"></p>',
  '    <div class="actions">',
  '      <div id="choices" aria-label="Choose a shape"></div>',
  '      <button type="button" class="action" id="watch" hidden><span aria-hidden="true">▶</span> Show me</button>',
  '      <button type="button" class="action flip" id="flip" hidden><span aria-hidden="true">↶</span> Flip</button>',
  '      <button type="button" class="action next" id="advance" hidden>Next stop</button>',
  '    </div>',
  '    <p id="clue" data-testid="grownup-clue" hidden></p>',
  '  </section>',
  '  <dialog aria-labelledby="about-title">',
  '    <div class="dialog-spark" aria-hidden="true">✦</div>',
  '    <h2 id="about-title">Inside Lumi’s world</h2>',
  '    <p>Some molecules fit into pockets in proteins. Their shape and the way they turn can affect how they fit and what happens in a cell.</p>',
  '    <p>Lumi’s world is a simplified model. The characters, glowing sparks and gates are part of the story.</p>',
  '    <button type="button" class="action" id="close-about">Back to Lumi</button>',
  '  </dialog>',
  '</main>',
].join('\n');

function byId<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T;
}

const game = document.querySelector<HTMLElement>('.game')!;
const stage = document.querySelector<HTMLElement>('.scene')!;
const progress = document.querySelector<HTMLOListElement>('.trail')!;
const title = byId('chapter-title');
const story = byId('story');
const watch = byId<HTMLButtonElement>('watch');
const flip = byId<HTMLButtonElement>('flip');
const advance = byId<HTMLButtonElement>('advance');
const sound = byId<HTMLButtonElement>('sound');
const together = byId<HTMLButtonElement>('together');
const choices = byId('choices');
const clue = byId('clue');
const feedback = byId('feedback');
const dialog = document.querySelector<HTMLDialogElement>('dialog')!;

let level = 0;
let won = false;
let finished = false;
let coPlay = false;
let muted = false;
let attempts = 0;
let lastMiss: Fit | undefined;
let audio: AudioContext | undefined;
let lab: Lab | undefined;
let controlTap: { button: HTMLButtonElement; id: number; x: number; y: number } | undefined;

try {
  lab = new Lab(stage, onFit, (turned) => {
    flip.classList.remove('hint');
    if (turned && !won) feedback.textContent = 'Now drag it to the pocket.';
    if (!turned && !won && attempts) feedback.textContent = 'Compare the raised bumps.';
    if (turned) chime([445, 540], .07);
  }, await loadGameArt());
} catch (error) {
  if (!(error instanceof Error) || !/WebGL/i.test(error.message)) throw error;
  stage.querySelector<HTMLElement>('.webgl-message')!.hidden = false;
}

function load(index: number, focus = true) {
  level = index;
  won = finished = false;
  attempts = 0;
  lastMiss = undefined;
  const chapter = stations[index];
  game.dataset.chapter = String(index);
  game.classList.remove('won', 'finished');
  title.textContent = chapter.title;
  story.textContent = chapter.task;
  feedback.textContent = '';
  advance.hidden = true;
  watch.hidden = index !== 0 || !lab;
  flip.hidden = chapter.axis === null || !lab;
  flip.classList.remove('hint');
  choices.hidden = chapter.molecules.length < 2 || !lab;
  choices.replaceChildren(...chapter.molecules.map((molecule, i) => makeChoice(molecule, i === 0)));
  updateTrail(index);
  updateClue();
  lab?.reset(chapter, index);
  if (focus) title.focus({ preventScroll: true });
}

function makeChoice(molecule: Molecule, selected: boolean) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'choice';
  button.setAttribute('aria-label', molecule.name);
  button.setAttribute('aria-pressed', String(selected));
  const model = document.createElement('span');
  model.className = 'mini-shape';
  model.style.setProperty('--molecule', molecule.color);
  model.setAttribute('aria-hidden', 'true');
  for (const { point: [x, y, z], radius } of molecule.lobes) {
    const dot = document.createElement('i');
    const size = radius * 31 + 'px';
    dot.style.cssText = 'left:' + (25 + x * 21) + 'px;top:' + (26 + z * 13 - y * 19) + 'px;width:' + size + ';height:' + size;
    model.append(dot);
  }
  button.append(model);
  button.addEventListener('click', () => {
    for (const choice of choices.children) choice.setAttribute('aria-pressed', String(choice === button));
    choices.classList.remove('hint');
    feedback.textContent = '';
    lab?.select(molecule);
    chime([550], .07);
  });
  return button;
}

function updateTrail(complete: number) {
  progress.replaceChildren(...stations.map((station, index) => {
    const stop = document.createElement('li');
    stop.className = index < complete ? 'earned' : index === level ? 'current' : '';
    if (index === level && index >= complete) stop.setAttribute('aria-current', 'step');
    stop.setAttribute('aria-label', station.title + (index < complete ? ', spark earned' : ''));
    stop.textContent = index < complete ? '★' : ['✦', '◈', '✧'][index];
    return stop;
  }));
}

function updateClue() {
  clue.hidden = !coPlay || finished;
  clue.textContent = won
    ? 'Ask together · ' + stations[level].question
    : 'Grown-up clue · ' + stations[level].clue;
}

function onFit(fit: Fit) {
  if (fit === 'match') {
    won = true;
    const current = stations[level];
    game.classList.add('won');
    title.textContent = current.reward;
    story.textContent = current.celebrate;
    feedback.textContent = '✦  Spark ' + (level + 1) + ' of 3';
    updateTrail(level + 1);
    updateClue();
    watch.hidden = flip.hidden = choices.hidden = true;
    advance.hidden = false;
    advance.textContent = level === stations.length - 1 ? 'Finish adventure' : 'Next stop';
    title.focus({ preventScroll: true });
    chime([523, 659, 784, 1046], .12);
    return;
  }

  attempts = fit === lastMiss ? attempts + 1 : 1;
  lastMiss = fit;
  if (fit === 'position') {
    feedback.textContent = attempts > 1 ? 'Aim the big bump at the biggest cup.' : 'Bring the piece a little closer.';
    if (attempts >= 3 && level === 0) lab?.showDemo();
  }
  if (fit === 'orientation') {
    feedback.textContent = attempts > 1 ? 'Tap Flip to turn the little bump.' : 'That bump points the other way.';
    if (attempts >= 3) flip.classList.add('hint');
  }
  if (fit === 'shape') {
    feedback.textContent = attempts > 1 ? 'Find the shape with two raised bumps.' : 'Try a different shape.';
    if (attempts >= 3) choices.classList.add('hint');
  }
}

function chime(notes: number[], interval: number) {
  if (muted || audio?.state !== 'running') return;
  const context = audio;
  for (const [i, hz] of notes.entries()) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const start = context.currentTime + i * interval;
    oscillator.frequency.value = hz;
    envelope.gain.setValueAtTime(.0001, start);
    envelope.gain.exponentialRampToValueAtTime(.07, start + .025);
    envelope.gain.exponentialRampToValueAtTime(.0001, start + .29);
    oscillator.connect(envelope).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + .3);
  }
}

async function enableSound() {
  if (muted) return;
  try {
    audio ??= new AudioContext();
    if (audio.state !== 'running') await audio.resume();
  } catch {
    muted = true;
    sound.setAttribute('aria-pressed', 'false');
  }
}

game.addEventListener('pointerdown', enableSound);
game.addEventListener('keydown', enableSound);
// A touch drag can suppress Chromium's next synthesized click. Dispatch the tap
// from touchend on controls only, while letting keyboard and mouse clicks through.
game.addEventListener('touchstart', (event) => {
  const button = (event.target as Element).closest('button');
  const touch = event.touches[0];
  controlTap = button && event.touches.length === 1
    ? { button, id: touch.identifier, x: touch.clientX, y: touch.clientY }
    : undefined;
}, { passive: true });
game.addEventListener('touchcancel', () => { controlTap = undefined; });
game.addEventListener('touchend', (event) => {
  const tap = controlTap;
  controlTap = undefined;
  if (!tap) return;
  const touch = Array.from(event.changedTouches).find(({ identifier }) => identifier === tap.id);
  if (!touch || Math.hypot(touch.clientX - tap.x, touch.clientY - tap.y) > 12) return;
  if (!tap.button.contains(document.elementFromPoint(touch.clientX, touch.clientY))) return;
  event.preventDefault();
  tap.button.click();
}, { passive: false });
sound.addEventListener('click', async () => {
  muted = !muted;
  sound.setAttribute('aria-pressed', String(!muted));
  if (!muted) {
    await enableSound();
    chime([659], .1);
  }
});

together.addEventListener('click', () => {
  coPlay = !coPlay;
  together.setAttribute('aria-pressed', String(coPlay));
  updateClue();
});
watch.addEventListener('click', () => lab?.showDemo());
flip.addEventListener('click', () => lab?.flip());
byId('about').addEventListener('click', () => dialog.showModal());
byId('close-about').addEventListener('click', () => dialog.close());
advance.addEventListener('click', () => {
  if (finished || level < stations.length - 1) {
    load(finished ? 0 : level + 1);
    return;
  }
  finished = true;
  game.classList.add('finished');
  title.textContent = 'Lumi’s world is glowing!';
  story.textContent = 'You found all three sparks. Shapes made the difference!';
  feedback.textContent = '★   ★   ★';
  clue.hidden = true;
  title.focus({ preventScroll: true });
  advance.textContent = 'Play again';
});

load(0, false);
[together, sound, byId<HTMLButtonElement>('about')].forEach((button) => { button.disabled = false; });
game.removeAttribute('aria-busy');
