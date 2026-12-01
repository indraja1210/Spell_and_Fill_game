
'use strict';

/* =========================================================
   1. CONSTANTS
   ========================================================= */
const STORAGE_KEY = 'spellAndFill.save.v1';
const SVG_NS = 'http://www.w3.org/2000/svg';
const PUZZLE_REWARD = 30;          // coins for finishing a picture
const TRICKY_CLUE_COST = 100;      // coins for the tricky clue
const RECENT_WORD_GAP = 5;         // words kept apart at a round boundary
const MAX_HISTORY = 50;            // completed words remembered
const PAGE_NAMES = ['game', 'clues', 'progress', 'colors'];

// The first three colours are free. The rest are bought in the Colours page.
const COLOR_CATALOG = [
  { id: 'lavender', name: 'Lavender',        hex: '#A78BFA', price: 0 },
  { id: 'pink',     name: 'Bubblegum Pink',  hex: '#F9A8D4', price: 0 },
  { id: 'mint',     name: 'Mint Green',      hex: '#86EFAC', price: 0 },
  { id: 'sky',      name: 'Sky Blue',        hex: '#7DD3FC', price: 100 },
  { id: 'sunny',    name: 'Sunshine Yellow', hex: '#FDE047', price: 200 },
  { id: 'peach',    name: 'Peach',           hex: '#FDBA74', price: 300 },
  { id: 'coral',    name: 'Coral',           hex: '#FB7185', price: 400 },
  { id: 'aqua',     name: 'Aqua',            hex: '#2DD4BF', price: 500 },
  { id: 'ocean',    name: 'Ocean Blue',      hex: '#3B82F6', price: 600 },
  { id: 'cherry',   name: 'Cherry Red',      hex: '#EF4444', price: 700 },
  { id: 'cocoa',    name: 'Cocoa Brown',     hex: '#B45F3A', price: 800 },
  { id: 'grass',    name: 'Grass Green',     hex: '#22C55E', price: 900 },
  { id: 'plum',     name: 'Midnight Plum',   hex: '#7E22CE', price: 1000 }
];
const START_COLOR_IDS = ['lavender', 'pink', 'mint'];

/* =========================================================
   2. PUZZLE LIBRARY
   ========================================================= */
let PUZZLES = [];            // validated puzzles, in the order they were registered
let PUZZLE_BY_ID = {};       // quick lookup by id

// Collect every puzzle from every pack and skip any that look broken.
function buildPuzzleLibrary() {
  const seenIds = new Set();
  const seenWords = new Set();
  const list = [];
  PUZZLE_PACKS.forEach(function (pack) {
    (pack.puzzles || []).forEach(function (puzzle) {
      const problem = findPuzzleProblem(puzzle, seenIds, seenWords);
      if (problem) {
        console.warn('Skipping puzzle "' + (puzzle && puzzle.id) + '": ' + problem);
        return;
      }
      seenIds.add(puzzle.id);
      seenWords.add(puzzle.word);
      list.push(puzzle);
    });
  });
  PUZZLES = list;
  PUZZLE_BY_ID = {};
  list.forEach(function (puzzle) { PUZZLE_BY_ID[puzzle.id] = puzzle; });
}

function findPuzzleProblem(puzzle, seenIds, seenWords) {
  if (!puzzle || typeof puzzle !== 'object') return 'not an object';
  if (typeof puzzle.id !== 'string' || !puzzle.id) return 'missing id';
  if (seenIds.has(puzzle.id)) return 'duplicate id';
  if (typeof puzzle.word !== 'string' || !/^[A-Z]+$/.test(puzzle.word)) return 'word must be capital letters A-Z';
  if (seenWords.has(puzzle.word)) return 'duplicate word';
  if (!Array.isArray(puzzle.sections) || puzzle.sections.length === 0) return 'no sketch sections';
  if (!puzzle.easyClue || !puzzle.trickyClue) return 'missing clue';
  return '';
}

function getUniqueLetters(word) {
  return Array.from(new Set(word.split('')));
}

function getCurrentPuzzle() {
  return state && state.puzzle ? PUZZLE_BY_ID[state.puzzle.id] : null;
}

/* =========================================================
   3. GAME STATE, SAVING AND LOADING
   ========================================================= */
let state = null;          // the one central game-state object
let activePage = 'game';

function createDefaultState() {
  return {
    coins: 0,
    unlockedColors: START_COLOR_IDS.slice(),
    selectedColor: 'lavender',
    soundOn: true,
    stats: { completed: 0, coinsEarned: 0, coinsSpent: 0 },
    history: [],     // newest first: { id, word, round, completedAt }
    round: { number: 1, order: [], position: 0, rewardedIds: [] },
    puzzle: null     // puzzle-specific state, see createPuzzleState()
  };
}

// Fresh progress for one picture.
function createPuzzleState(puzzle) {
  return {
    id: puzzle.id,
    guessed: [],                                   // every letter tapped
    wrong: [],                                     // the wrong ones
    sectionColors: puzzle.sections.map(function () { return null; }),   // hex or null per section
    colorStack: [],                                // [{ index, color, previous }] oldest first
    easyShown: false,
    trickyBought: false,
    completed: false,
    rewarded: false                                // true once the 30 coins were paid
  };
}

function isHexColor(value) {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}

function toSafeNumber(value) {
  return (typeof value === 'number' && isFinite(value) && value >= 0) ? Math.floor(value) : 0;
}

function getColorById(id) {
  return COLOR_CATALOG.find(function (color) { return color.id === id; }) || null;
}

function getSelectedHex() {
  const color = getColorById(state.selectedColor) || COLOR_CATALOG[0];
  return color.hex;
}

// Read the saved game and replace anything invalid with a safe default.
function loadSavedState() {
  const fresh = createDefaultState();
  let raw = null;
  try {
    const text = window.localStorage.getItem(STORAGE_KEY);
    if (text) raw = JSON.parse(text);
  } catch (error) {
    console.warn('Could not read the saved game, starting fresh.', error);
  }
  if (!raw || typeof raw !== 'object') return fresh;

  fresh.coins = toSafeNumber(raw.coins);
  fresh.soundOn = raw.soundOn !== false;

  // Colours: the free three are always unlocked
  const unlocked = new Set(START_COLOR_IDS);
  if (Array.isArray(raw.unlockedColors)) {
    raw.unlockedColors.forEach(function (id) { if (getColorById(id)) unlocked.add(id); });
  }
  fresh.unlockedColors = COLOR_CATALOG.map(function (c) { return c.id; }).filter(function (id) { return unlocked.has(id); });
  fresh.selectedColor = (typeof raw.selectedColor === 'string' && unlocked.has(raw.selectedColor)) ? raw.selectedColor : 'lavender';

  if (raw.stats && typeof raw.stats === 'object') {
    fresh.stats.completed = toSafeNumber(raw.stats.completed);
    fresh.stats.coinsEarned = toSafeNumber(raw.stats.coinsEarned);
    fresh.stats.coinsSpent = toSafeNumber(raw.stats.coinsSpent);
  }

  if (Array.isArray(raw.history)) {
    fresh.history = raw.history.filter(function (item) {
      return item && typeof item.word === 'string' && /^[A-Z]+$/.test(item.word);
    }).slice(0, MAX_HISTORY).map(function (item) {
      return {
        id: String(item.id || ''),
        word: item.word,
        round: Math.max(1, toSafeNumber(item.round)),
        completedAt: toSafeNumber(item.completedAt)
      };
    });
  }

  if (raw.round && typeof raw.round === 'object') {
    fresh.round.number = Math.max(1, toSafeNumber(raw.round.number));
    fresh.round.order = Array.isArray(raw.round.order) ? raw.round.order.filter(function (id) { return typeof id === 'string'; }) : [];
    fresh.round.position = toSafeNumber(raw.round.position);
    fresh.round.rewardedIds = Array.isArray(raw.round.rewardedIds) ? raw.round.rewardedIds.filter(function (id) { return typeof id === 'string'; }) : [];
  }

  fresh.puzzle = sanitizePuzzleState(raw.puzzle);
  return fresh;
}

// Check a saved puzzle state against the real puzzle. Returns null if unusable.
function sanitizePuzzleState(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const puzzle = PUZZLE_BY_ID[raw.id];
  if (!puzzle) return null;

  const clean = createPuzzleState(puzzle);
  const total = puzzle.sections.length;

  // Letters: only single capital letters, no repeats
  if (Array.isArray(raw.guessed)) {
    raw.guessed.forEach(function (letter) {
      if (typeof letter === 'string' && /^[A-Z]$/.test(letter) && clean.guessed.indexOf(letter) === -1) {
        clean.guessed.push(letter);
      }
    });
  }
  clean.wrong = clean.guessed.filter(function (letter) { return puzzle.word.indexOf(letter) === -1; });

  // Section colours
  if (Array.isArray(raw.sectionColors)) {
    for (let i = 0; i < total; i++) {
      if (isHexColor(raw.sectionColors[i])) clean.sectionColors[i] = raw.sectionColors[i];
    }
  }
  if (Array.isArray(raw.colorStack)) {
    raw.colorStack.forEach(function (entry) {
      if (entry && Number.isInteger(entry.index) && entry.index >= 0 && entry.index < total &&
          isHexColor(entry.color) && clean.sectionColors[entry.index] === entry.color) {
        clean.colorStack.push({ index: entry.index, color: entry.color, previous: isHexColor(entry.previous) ? entry.previous : null });
      }
    });
  }

  clean.easyShown = raw.easyShown === true;
  clean.trickyBought = raw.trickyBought === true;

  // A solved word is always a completed puzzle. Never pay again for it.
  clean.completed = isWordSolved(puzzle, clean.guessed);
  clean.rewarded = clean.completed;
  if (clean.completed) {
    const fillColor = isHexColor(raw.fillColor) ? raw.fillColor : '#A78BFA';
    for (let i = 0; i < total; i++) {
      if (!clean.sectionColors[i]) clean.sectionColors[i] = fillColor;
    }
    clean.fillColor = fillColor;
  }
  return clean;
}

function saveGameState() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn('Could not save the game.', error);
  }
}

/* =========================================================
   4. SOUND (Web Audio API - no audio files needed)
   ========================================================= */
let audioContext = null;
const lastSoundTime = {};       // when each sound last played
// Minimum gap (ms) before the same sound can play again - stops rapid-tap noise
const SOUND_COOLDOWN = {
  click: 120, tap: 70, correct: 180, wrong: 180, sparkle: 180,
  coin: 300, unlock: 400, complete: 1500, clue: 400
};

function ensureAudioContext() {
  const AudioClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioClass) return null;
  if (!audioContext) {
    try { audioContext = new AudioClass(); } catch (error) { return null; }
  }
  if (audioContext.state === 'suspended' && audioContext.resume) {
    audioContext.resume();
  }
  return audioContext;
}

// Mobile browsers only allow sound after a touch. This runs on the first touch/click.
let audioUnlocked = false;
function unlockAudioOnFirstTouch() {
  if (audioUnlocked) return;
  const context = ensureAudioContext();
  if (!context) return;
  try {
    const silent = context.createBuffer(1, 1, 22050);
    const source = context.createBufferSource();
    source.buffer = silent;
    source.connect(context.destination);
    source.start(0);
    audioUnlocked = true;
  } catch (error) { /* ignore */ }
}

// One soft note. 'slideTo' glides the pitch.
function playTone(context, frequency, startOffset, duration, type, volume, slideTo) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const start = context.currentTime + startOffset;
  oscillator.type = type || 'sine';
  oscillator.frequency.setValueAtTime(frequency, start);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.05);
}

// Each sound is a short list of notes: playTone(context, freq, offset, length, wave, volume, glideTo)
const SOUND_RECIPES = {
  click:    function (c, d) { playTone(c, 660, d, 0.05, 'sine', 0.10); },
  tap:      function (c, d) { playTone(c, 480, d, 0.06, 'triangle', 0.14); },
  correct:  function (c, d) { playTone(c, 659, d, 0.14, 'sine', 0.20); playTone(c, 880, d + 0.09, 0.22, 'sine', 0.20); },
  wrong:    function (c, d) { playTone(c, 240, d, 0.22, 'sawtooth', 0.09, 130); },
  sparkle:  function (c, d) {
    playTone(c, 1319, d, 0.09, 'sine', 0.07);
    playTone(c, 1760, d + 0.05, 0.09, 'sine', 0.07);
    playTone(c, 2349, d + 0.10, 0.14, 'sine', 0.06);
  },
  coin:     function (c, d) { playTone(c, 988, d, 0.08, 'square', 0.07); playTone(c, 1319, d + 0.08, 0.28, 'square', 0.07); },
  unlock:   function (c, d) {
    [523, 659, 784, 1047].forEach(function (f, i) { playTone(c, f, d + i * 0.09, 0.2, 'triangle', 0.18); });
  },
  complete: function (c, d) {
    const melody = [523, 659, 784, 1047, 784, 1047, 1319];
    melody.forEach(function (f, i) {
      playTone(c, f, d + i * 0.13, i === melody.length - 1 ? 0.5 : 0.18, 'triangle', 0.2);
    });
  },
  clue:     function (c, d) {
    playTone(c, 440, d, 0.1, 'triangle', 0.16);
    playTone(c, 587, d + 0.1, 0.1, 'triangle', 0.16);
    playTone(c, 740, d + 0.2, 0.2, 'triangle', 0.16);
  }
};

function playSound(name, delaySeconds) {
  if (!state || !state.soundOn) return;
  const recipe = SOUND_RECIPES[name];
  if (!recipe) return;
  const now = Date.now();
  if (lastSoundTime[name] && now - lastSoundTime[name] < (SOUND_COOLDOWN[name] || 100)) return;
  lastSoundTime[name] = now;
  const context = ensureAudioContext();
  if (!context) return;
  try { recipe(context, delaySeconds || 0); } catch (error) { console.warn('Sound failed', error); }
}

function toggleSound() {
  state.soundOn = !state.soundOn;
  saveGameState();
  renderSoundToggle();
  if (state.soundOn) {
    unlockAudioOnFirstTouch();
    lastSoundTime.click = 0;
    playSound('click');
  }
}

/* =========================================================
   5. SMALL UI HELPERS
   ========================================================= */
function byId(id) { return document.getElementById(id); }

function makeElement(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function clearChildren(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function prefersReducedMotion() {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

let toastTimer = null;
function showToast(message, kind) {
  const toast = byId('toast');
  toast.textContent = message;
  toast.className = 'toast show ' + (kind || 'info');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { toast.className = 'toast'; }, 2600);
}

// A simple pop-up. buttons: [{ label, kind: 'primary'|'ghost'|'danger', onClick }]
function openModal(options) {
  byId('modal-title').textContent = options.title || '';
  const body = byId('modal-body');
  clearChildren(body);
  if (options.message) body.appendChild(makeElement('p', 'modal-text', options.message));
  if (options.bodyNode) body.appendChild(options.bodyNode);
  const actions = byId('modal-actions');
  clearChildren(actions);
  (options.buttons || [{ label: 'OK', kind: 'primary' }]).forEach(function (spec) {
    const button = makeElement('button', 'btn ' + (spec.kind || 'ghost'), spec.label);
    button.type = 'button';
    button.addEventListener('click', function () {
      closeModal();
      if (spec.onClick) spec.onClick();
    });
    actions.appendChild(button);
  });
  byId('modal').hidden = false;
}

function closeModal() {
  byId('modal').hidden = true;
}

function isModalOpen() {
  return !byId('modal').hidden;
}

function launchConfetti() {
  if (prefersReducedMotion()) return;
  const holder = byId('confetti');
  clearChildren(holder);
  const palette = ['#A78BFA', '#F9A8D4', '#86EFAC', '#FDE047', '#7DD3FC', '#FDBA74'];
  for (let i = 0; i < 28; i++) {
    const piece = makeElement('span', 'confetti-piece');
    piece.style.left = (Math.random() * 100) + '%';
    piece.style.background = palette[i % palette.length];
    piece.style.animationDelay = (Math.random() * 0.4) + 's';
    piece.style.animationDuration = (1.2 + Math.random() * 0.9) + 's';
    holder.appendChild(piece);
  }
  setTimeout(function () { clearChildren(holder); }, 2600);
}

/* =========================================================
   6. ROUNDS AND PUZZLE FLOW
   ========================================================= */
// Fisher-Yates shuffle (returns a new array)
function shuffleList(list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

// A shuffled order of every puzzle. Words played at the end of the last round
// are moved away from the start of the new one, where possible.
function buildShuffledOrder(recentIds) {
  const order = shuffleList(PUZZLES.map(function (p) { return p.id; }));
  const recent = new Set(recentIds || []);
  const gap = Math.min(RECENT_WORD_GAP, order.length - 1);
  for (let i = 0; i < gap; i++) {
    if (!recent.has(order[i])) continue;
    for (let j = gap; j < order.length; j++) {
      if (!recent.has(order[j])) {
        const temp = order[i];
        order[i] = order[j];
        order[j] = temp;
        break;
      }
    }
  }
  return order;
}

function startNewRound() {
  const previous = state.round.order;
  const hadRound = previous.length > 0;
  const recentIds = previous.slice(-RECENT_WORD_GAP);
  state.round.number = hadRound ? state.round.number + 1 : state.round.number;
  state.round.order = buildShuffledOrder(recentIds);
  state.round.position = 0;
  state.round.rewardedIds = [];
}

// Make the saved round match the puzzles that exist now (new packs may have been added).
function repairRound() {
  const knownIds = PUZZLES.map(function (p) { return p.id; });
  const known = new Set(knownIds);
  const order = state.round.order.filter(function (id, index, all) {
    return known.has(id) && all.indexOf(id) === index;
  });
  if (order.length === 0) {
    state.round.order = [];
    startNewRound();
    return;
  }
  let position = state.puzzle ? order.indexOf(state.puzzle.id) : -1;
  if (position < 0) position = Math.min(state.round.position, order.length - 1);
  // Add puzzles that are new since this round started, somewhere after the current one
  knownIds.forEach(function (id) {
    if (order.indexOf(id) === -1) {
      const spot = position + 1 + Math.floor(Math.random() * (order.length - position));
      order.splice(spot, 0, id);
    }
  });
  state.round.order = order;
  state.round.position = position;
  state.round.rewardedIds = state.round.rewardedIds.filter(function (id) { return known.has(id); });
}

// Start a brand-new attempt at one picture.
function resetPuzzle(puzzleId) {
  const puzzle = PUZZLE_BY_ID[puzzleId];
  state.puzzle = createPuzzleState(puzzle);
}

function loadPuzzle(puzzleId) {
  resetPuzzle(puzzleId);
  renderSketch();
  renderAll();
}

function nextPicture() {
  if (!state.puzzle || !state.puzzle.completed) return;
  state.round.position += 1;
  if (state.round.position >= state.round.order.length) {
    startNewRound();
    showToast('Round ' + state.round.number + ' begins. Fresh shuffle!', 'good');
  }
  loadPuzzle(state.round.order[state.round.position]);
  saveGameState();
  navigateToPage('game');
}

/* =========================================================
   7. CORE GAME RULES
   ========================================================= */
function isWordSolved(puzzle, guessed) {
  return getUniqueLetters(puzzle.word).every(function (letter) { return guessed.indexOf(letter) !== -1; });
}

function getSolvedLetterCount() {
  const puzzle = getCurrentPuzzle();
  return getUniqueLetters(puzzle.word).filter(function (letter) { return state.puzzle.guessed.indexOf(letter) !== -1; }).length;
}

function getColoredSectionCount() {
  return state.puzzle.sectionColors.filter(function (c) { return c; }).length;
}

// The word as an array: each slot is the letter if guessed, or '' if still hidden.
function getMaskedWord() {
  const puzzle = getCurrentPuzzle();
  return puzzle.word.split('').map(function (letter) {
    return state.puzzle.guessed.indexOf(letter) !== -1 ? letter : '';
  });
}

function onLetterPressed(letter) {
  unlockAudioOnFirstTouch();
  guessLetter(letter);
}

// One letter guess. Returns true if the guess was accepted.
function guessLetter(rawLetter) {
  const puzzle = getCurrentPuzzle();
  const progress = state.puzzle;
  if (!puzzle || !progress || progress.completed) return false;

  const letter = String(rawLetter).toUpperCase();
  if (!/^[A-Z]$/.test(letter)) return false;
  if (progress.guessed.indexOf(letter) !== -1) return false;   // already tried: ignore

  progress.guessed.push(letter);
  playSound('tap');

  if (puzzle.word.indexOf(letter) !== -1) {
    // Correct: show every matching slot, but colour just ONE section
    revealMatchingLetters(letter);
    const coloredIndex = colorNextSection();
    playSound('correct', 0.06);
    if (coloredIndex >= 0) playSound('sparkle', 0.22);
    if (!checkPuzzleCompletion()) {
      showToast('Yes! ' + letter + ' is in the word.', 'good');
    }
  } else {
    // Wrong: remove only the most recent colour
    progress.wrong.push(letter);
    const removedIndex = removeLastColoredSection();
    playSound('wrong', 0.06);
    showToast(removedIndex >= 0 ? 'No ' + letter + '. The last colour faded.' : 'No ' + letter + ' in this word.', 'bad');
    shakeWordSlots();
  }

  saveGameState();
  renderWordSlots();
  renderKeypad();
  renderProgressBar();
  renderClueBanner();
  renderResultPanel();
  return true;
}

// Show the letter in every slot where it appears (APPLE + P shows both P's)
function revealMatchingLetters(letter) {
  renderWordSlots(letter);
}

// Colour the first uncoloured section with the selected colour.
// Returns the section index, or -1 when every section is already coloured.
function colorNextSection() {
  const progress = state.puzzle;
  const index = progress.sectionColors.findIndex(function (c) { return !c; });
  if (index === -1) return -1;
  const color = getSelectedHex();
  progress.colorStack.push({ index: index, color: color, previous: progress.sectionColors[index] });
  progress.sectionColors[index] = color;
  paintSection(index, color, true);
  return index;
}

// Undo the most recent colouring. Returns the section index, or -1 if there was none.
function removeLastColoredSection() {
  const progress = state.puzzle;
  const entry = progress.colorStack.pop();
  if (!entry) return -1;
  progress.sectionColors[entry.index] = entry.previous;
  paintSection(entry.index, entry.previous, true);
  return entry.index;
}

function checkPuzzleCompletion() {
  const puzzle = getCurrentPuzzle();
  if (state.puzzle.completed) return true;
  if (!isWordSolved(puzzle, state.puzzle.guessed)) return false;
  completePuzzle();
  return true;
}

// Finish the picture, pay the reward once, and record the result.
function completePuzzle() {
  const puzzle = getCurrentPuzzle();
  const progress = state.puzzle;
  if (progress.completed && progress.rewarded) return;

  progress.completed = true;
  progress.fillColor = getSelectedHex();
  fillRemainingSections();

  const paidThisRound = state.round.rewardedIds.indexOf(puzzle.id) !== -1;
  if (!progress.rewarded && !paidThisRound) {
    progress.rewarded = true;
    state.round.rewardedIds.push(puzzle.id);
    awardCoins(PUZZLE_REWARD);
    state.stats.completed += 1;
    state.history.unshift({ id: puzzle.id, word: puzzle.word, round: state.round.number, completedAt: Date.now() });
    if (state.history.length > MAX_HISTORY) state.history.length = MAX_HISTORY;
  }

  playSound('complete');
  playSound('coin', 0.95);
  launchConfetti();
  showToast('Picture complete! +' + PUZZLE_REWARD + ' coins', 'good');
  saveGameState();
  renderAll();
  const panel = byId('result-panel');
  if (panel.scrollIntoView) panel.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
}

// Fill every section that is still empty with the selected colour.
function fillRemainingSections() {
  const progress = state.puzzle;
  const color = getSelectedHex();
  const version = sketchVersion;
  let delay = 0;
  progress.sectionColors.forEach(function (existing, index) {
    if (existing) return;
    progress.sectionColors[index] = color;
    // Only the drawing is delayed (for the sparkle effect). The data changes right now.
    if (prefersReducedMotion()) {
      paintSection(index, color, false);
    } else {
      delay += 90;
      setTimeout(function () {
        if (version === sketchVersion) paintSection(index, color, true);
      }, delay);
    }
  });
}

function awardCoins(amount) {
  state.coins += amount;
  state.stats.coinsEarned += amount;
  renderCoins();
  bumpCoinBadge();
}

/* =========================================================
   8. CLUES, COLOURS AND COINS
   ========================================================= */
function showEasyClue() {
  if (!state.puzzle) return;
  state.puzzle.easyShown = true;
  saveGameState();
  renderCluesPage();
  renderClueBanner();
}

// Step 1: ask the player to confirm (nothing is charged yet).
function purchaseTrickyClue() {
  const progress = state.puzzle;
  if (!progress || progress.trickyBought) return;
  if (progress.completed) {
    showToast('This picture is already solved.', 'info');
    return;
  }
  if (state.coins < TRICKY_CLUE_COST) {
    const missing = TRICKY_CLUE_COST - state.coins;
    openModal({
      title: 'Not enough coins yet',
      message: 'The tricky clue costs ' + TRICKY_CLUE_COST + ' coins and you have ' + state.coins +
               '. Solve a few more pictures (+' + PUZZLE_REWARD + ' each) to collect the missing ' + missing + '.',
      buttons: [{ label: 'Got it', kind: 'primary' }]
    });
    return;
  }
  openModal({
    title: 'Buy the tricky clue?',
    message: 'It costs ' + TRICKY_CLUE_COST + ' coins and you will have ' + (state.coins - TRICKY_CLUE_COST) +
             ' left. You only pay once for this picture.',
    buttons: [
      { label: 'Not now', kind: 'ghost' },
      { label: 'Buy for ' + TRICKY_CLUE_COST + ' coins', kind: 'primary', onClick: payForTrickyClue }
    ]
  });
}

// Step 2: the player said yes, so take the coins and reveal the clue.
function payForTrickyClue() {
  const progress = state.puzzle;
  if (!progress || progress.trickyBought || progress.completed) return false;
  if (state.coins < TRICKY_CLUE_COST) return false;
  state.coins -= TRICKY_CLUE_COST;
  state.stats.coinsSpent += TRICKY_CLUE_COST;
  progress.trickyBought = true;
  saveGameState();
  playSound('clue');
  renderAll();
  return true;
}

function selectColor(colorId) {
  if (state.unlockedColors.indexOf(colorId) === -1) return false;   // locked colours cannot be chosen
  state.selectedColor = colorId;
  saveGameState();
  renderColorPicker();
  renderColorShop();
  return true;
}

function unlockColor(colorId) {
  const color = getColorById(colorId);
  if (!color) return false;
  if (state.unlockedColors.indexOf(colorId) !== -1) {
    showToast(color.name + ' is already unlocked.', 'info');
    return false;
  }
  if (state.coins < color.price) {
    showToast('You need ' + (color.price - state.coins) + ' more coins for ' + color.name + '.', 'bad');
    return false;
  }
  state.coins -= color.price;
  state.stats.coinsSpent += color.price;
  state.unlockedColors.push(colorId);
  saveGameState();
  playSound('unlock');
  showToast(color.name + ' unlocked! Tap it to use it.', 'good');
  renderAll();
  return true;
}

/* =========================================================
   9. RENDERING
   ========================================================= */
let sketchVersion = 0;        // changes every time the drawing is rebuilt
let sectionNodes = [];        // the SVG elements for the current sketch

function buildSvgShape(spec) {
  const node = document.createElementNS(SVG_NS, spec.tag);
  Object.keys(spec.attrs).forEach(function (name) { node.setAttribute(name, spec.attrs[name]); });
  return node;
}

// Draw the current puzzle's outline and apply any saved colours.
function renderSketch() {
  const puzzle = getCurrentPuzzle();
  const svg = byId('sketch');
  clearChildren(svg);
  sketchVersion += 1;
  sectionNodes = [];
  if (!puzzle) return;

  svg.setAttribute('aria-label', 'Colouring sketch with ' + puzzle.sections.length + ' sections');
  svg.setAttribute('data-puzzle', puzzle.id);
  puzzle.sections.forEach(function (spec, index) {
    const node = buildSvgShape(spec);
    node.setAttribute('class', 'section');
    node.setAttribute('data-section', puzzle.id + '-' + index);   // unique id for every section
    const color = state.puzzle.sectionColors[index];
    if (color) node.style.fill = color;
    svg.appendChild(node);
    sectionNodes.push(node);
  });
  (puzzle.details || []).forEach(function (spec) {
    const node = buildSvgShape(spec);
    node.setAttribute('class', spec.cls || 'detail');
    svg.appendChild(node);
  });
}

// Change the colour of one section (colour = null puts it back to white).
function paintSection(index, color, animate) {
  const node = sectionNodes[index];
  if (!node) return;
  node.style.fill = color || '';
  if (animate && !prefersReducedMotion()) {
    node.classList.add('flash');
    setTimeout(function () { node.classList.remove('flash'); }, 520);
  }
}

function renderCoins() {
  byId('coin-count').textContent = String(state.coins);
}

function bumpCoinBadge() {
  const badge = byId('coin-badge');
  badge.classList.add('bump');
  setTimeout(function () { badge.classList.remove('bump'); }, 500);
}

function renderSoundToggle() {
  const button = byId('sound-toggle');
  button.setAttribute('aria-pressed', state.soundOn ? 'true' : 'false');
  byId('sound-icon').textContent = state.soundOn ? '🔊' : '🔇';
  byId('sound-label').textContent = state.soundOn ? 'Sound ON' : 'Sound OFF';
  button.className = 'sound-btn ' + (state.soundOn ? 'on' : 'off');
}

function renderWordSlots(newLetter) {
  const puzzle = getCurrentPuzzle();
  const holder = byId('word-slots');
  clearChildren(holder);
  if (!puzzle) return;
  getMaskedWord().forEach(function (letter, index) {
    const slot = makeElement('div', 'slot' + (letter ? ' filled' : ''), letter);
    if (letter && letter === newLetter) slot.className += ' just-revealed';
    slot.setAttribute('data-position', String(index));
    holder.appendChild(slot);
  });
  holder.setAttribute('aria-label', 'Word with ' + puzzle.word.length + ' letters, ' + state.puzzle.guessed.length + ' guesses made');
  const wrong = byId('wrong-letters');
  wrong.textContent = state.puzzle.wrong.length ? 'Missed: ' + state.puzzle.wrong.join(' ') : 'No misses yet';
}

function shakeWordSlots() {
  if (prefersReducedMotion()) return;
  const holder = byId('word-slots');
  holder.classList.add('shake');
  setTimeout(function () { holder.classList.remove('shake'); }, 450);
}

let keypadBuilt = false;
function buildKeypad() {
  const keypad = byId('keypad');
  clearChildren(keypad);
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(function (letter) {
    const key = makeElement('button', 'key', letter);
    key.type = 'button';
    key.id = 'key-' + letter;
    key.setAttribute('data-sound', 'tap');       // the guess plays its own sound
    key.addEventListener('click', function () { onLetterPressed(letter); });
    keypad.appendChild(key);
  });
  keypadBuilt = true;
}

function renderKeypad() {
  if (!keypadBuilt) buildKeypad();
  const puzzle = getCurrentPuzzle();
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(function (letter) {
    const key = byId('key-' + letter);
    const guessed = state.puzzle.guessed.indexOf(letter) !== -1;
    let status = 'key';
    if (guessed) status += puzzle.word.indexOf(letter) !== -1 ? ' correct' : ' wrong';
    key.className = status;
    key.disabled = guessed || state.puzzle.completed;
  });
}

function renderProgressBar() {
  const puzzle = getCurrentPuzzle();
  const total = getUniqueLetters(puzzle.word).length;
  const solved = getSolvedLetterCount();
  byId('progress-fill').style.width = Math.round((solved / total) * 100) + '%';
  byId('progress-text').textContent = solved + ' of ' + total + ' letters found';
  byId('picture-label').textContent = 'Picture ' + (state.round.position + 1) + ' of ' + state.round.order.length + '  ·  Round ' + state.round.number;
  const badge = byId('difficulty-badge');
  badge.textContent = puzzle.difficulty;
  badge.className = 'badge ' + puzzle.difficulty;
}

function renderColorPicker() {
  const holder = byId('color-picker');
  clearChildren(holder);
  state.unlockedColors.forEach(function (colorId) {
    const color = getColorById(colorId);
    const selected = colorId === state.selectedColor;
    const swatch = makeElement('button', 'swatch' + (selected ? ' selected' : ''));
    swatch.type = 'button';
    swatch.style.background = color.hex;
    swatch.title = color.name;
    swatch.setAttribute('aria-label', color.name + (selected ? ' (selected)' : ''));
    swatch.setAttribute('aria-pressed', selected ? 'true' : 'false');
    if (selected) swatch.textContent = '✓';
    swatch.addEventListener('click', function () { selectColor(colorId); });
    holder.appendChild(swatch);
  });
}

// The small clue strip under the sketch (only shows clues the player already opened)
function renderClueBanner() {
  const puzzle = getCurrentPuzzle();
  const banner = byId('clue-banner');
  clearChildren(banner);
  const progress = state.puzzle;
  if (!progress.easyShown && !progress.trickyBought) {
    banner.hidden = true;
    return;
  }
  banner.hidden = false;
  if (progress.easyShown) banner.appendChild(makeElement('p', 'banner-line', '💡 ' + puzzle.easyClue));
  if (progress.trickyBought) banner.appendChild(makeElement('p', 'banner-line', '🧩 ' + puzzle.trickyClue));
}

function renderResultPanel() {
  const puzzle = getCurrentPuzzle();
  const panel = byId('result-panel');
  panel.hidden = !state.puzzle.completed;
  if (!state.puzzle.completed) return;
  byId('result-word').textContent = puzzle.word;
  byId('result-reward').textContent = '+' + PUZZLE_REWARD + ' coins earned';
}

function renderCluesPage() {
  const puzzle = getCurrentPuzzle();
  const progress = state.puzzle;
  const holder = byId('clues-content');
  clearChildren(holder);

  holder.appendChild(makeElement('p', 'page-note', 'Clues for the current picture (' + puzzle.word.length + ' letters). Your guesses and colours are kept.'));

  // Easy clue (free)
  const easy = makeElement('div', 'card clue-card');
  easy.appendChild(makeElement('h3', 'card-title', '💡 Easy clue'));
  if (progress.easyShown) {
    easy.appendChild(makeElement('p', 'clue-text', puzzle.easyClue));
  } else {
    easy.appendChild(makeElement('p', 'clue-hint', 'A simple hint. It is free.'));
    const showButton = makeElement('button', 'btn primary', 'Show easy clue');
    showButton.type = 'button';
    showButton.addEventListener('click', showEasyClue);
    easy.appendChild(showButton);
  }
  holder.appendChild(easy);

  // Tricky clue (costs coins)
  const tricky = makeElement('div', 'card clue-card');
  tricky.appendChild(makeElement('h3', 'card-title', '🧩 Tricky clue'));
  if (progress.trickyBought) {
    tricky.appendChild(makeElement('p', 'clue-text', puzzle.trickyClue));
    tricky.appendChild(makeElement('p', 'clue-hint', 'Already bought for this picture.'));
  } else {
    tricky.appendChild(makeElement('p', 'clue-hint', 'A cleverer, more indirect hint. It costs ' + TRICKY_CLUE_COST + ' coins, paid once per picture.'));
    const buyButton = makeElement('button', 'btn primary', progress.completed ? 'Picture solved' : 'Buy for ' + TRICKY_CLUE_COST + ' coins');
    buyButton.type = 'button';
    buyButton.disabled = progress.completed;
    buyButton.setAttribute('data-sound', 'custom');
    buyButton.addEventListener('click', purchaseTrickyClue);
    tricky.appendChild(buyButton);
    tricky.appendChild(makeElement('p', 'clue-hint', 'Your coins: ' + state.coins));
  }
  holder.appendChild(tricky);

  const back = makeElement('button', 'btn ghost wide', '← Back to the picture');
  back.type = 'button';
  back.addEventListener('click', function () { navigateToPage('game'); });
  holder.appendChild(back);
}

function renderProgress() {
  const holder = byId('progress-content');
  clearChildren(holder);
  const puzzle = getCurrentPuzzle();

  const grid = makeElement('div', 'stat-grid');
  [
    ['🏆', 'Pictures completed', state.stats.completed],
    ['🪙', 'Total coins earned', state.stats.coinsEarned],
    ['👛', 'Coins now', state.coins],
    ['🎨', 'Colours unlocked', state.unlockedColors.length + ' / ' + COLOR_CATALOG.length]
  ].forEach(function (item) {
    const card = makeElement('div', 'card stat-card');
    card.appendChild(makeElement('div', 'stat-icon', item[0]));
    card.appendChild(makeElement('div', 'stat-value', String(item[2])));
    card.appendChild(makeElement('div', 'stat-label', item[1]));
    grid.appendChild(card);
  });
  holder.appendChild(grid);

  // Current picture
  const current = makeElement('div', 'card');
  current.appendChild(makeElement('h3', 'card-title', 'Current picture'));
  current.appendChild(makeBar('Letters found', getSolvedLetterCount(), getUniqueLetters(puzzle.word).length));
  current.appendChild(makeBar('Sections coloured', getColoredSectionCount(), puzzle.sections.length));
  holder.appendChild(current);

  // Round
  const round = makeElement('div', 'card');
  round.appendChild(makeElement('h3', 'card-title', 'Round ' + state.round.number));
  const finished = state.round.position + (state.puzzle.completed ? 1 : 0);
  round.appendChild(makeBar('Pictures this round', finished, state.round.order.length));
  round.appendChild(makeElement('p', 'clue-hint', 'When all ' + PUZZLES.length + ' pictures are done, a new shuffled round starts.'));
  holder.appendChild(round);

  // Recent words
  const recent = makeElement('div', 'card');
  recent.appendChild(makeElement('h3', 'card-title', 'Recent completed words'));
  if (state.history.length === 0) {
    recent.appendChild(makeElement('p', 'clue-hint', 'Nothing yet. Solve your first picture!'));
  } else {
    const list = makeElement('div', 'recent-list');
    state.history.slice(0, 10).forEach(function (entry) {
      const chip = makeElement('span', 'chip', entry.word);
      chip.title = 'Round ' + entry.round;
      list.appendChild(chip);
    });
    recent.appendChild(list);
  }
  holder.appendChild(recent);
}

function makeBar(label, value, total) {
  const wrapper = makeElement('div', 'bar-row');
  wrapper.appendChild(makeElement('div', 'bar-label', label + ': ' + value + ' / ' + total));
  const track = makeElement('div', 'bar-track');
  const fill = makeElement('div', 'bar-fill');
  fill.style.width = (total ? Math.round((value / total) * 100) : 0) + '%';
  track.appendChild(fill);
  wrapper.appendChild(track);
  return wrapper;
}

function renderColorShop() {
  const holder = byId('colors-content');
  clearChildren(holder);
  holder.appendChild(makeElement('p', 'page-note', 'Unlock new colours with coins. Each one is yours for good.'));
  const grid = makeElement('div', 'color-grid');
  COLOR_CATALOG.forEach(function (color) {
    const unlocked = state.unlockedColors.indexOf(color.id) !== -1;
    const selected = state.selectedColor === color.id;
    const card = makeElement('div', 'card color-card' + (unlocked ? '' : ' locked') + (selected ? ' selected' : ''));
    const preview = makeElement('div', 'color-preview');
    preview.style.background = color.hex;
    if (!unlocked) preview.appendChild(makeElement('span', 'lock', '🔒'));
    card.appendChild(preview);
    card.appendChild(makeElement('div', 'color-name', color.name));
    card.appendChild(makeElement('div', 'color-price', unlocked ? 'Unlocked' : '🪙 ' + color.price + ' coins'));

    const button = makeElement('button', 'btn ' + (unlocked ? 'ghost' : 'primary') + ' small');
    button.type = 'button';
    if (unlocked) {
      button.textContent = selected ? 'In use' : 'Use colour';
      button.disabled = selected;
      button.addEventListener('click', function () { selectColor(color.id); });
    } else {
      button.textContent = 'Unlock';
      button.setAttribute('data-sound', 'custom');
      button.addEventListener('click', function () { unlockColor(color.id); });
    }
    card.appendChild(button);
    grid.appendChild(card);
  });
  holder.appendChild(grid);
}

function renderAll() {
  if (!state.puzzle) return;
  if (byId('sketch').getAttribute('data-puzzle') !== state.puzzle.id) renderSketch();
  renderCoins();
  renderSoundToggle();
  renderWordSlots();
  renderKeypad();
  renderProgressBar();
  renderColorPicker();
  renderClueBanner();
  renderResultPanel();
  renderCluesPage();
  renderProgress();
  renderColorShop();
}

/* =========================================================
   10. NAVIGATION, SETTINGS AND START-UP
   ========================================================= */
function showHomePage() {
  document.body.classList.add('home-screen-active');
  byId('page-home').hidden = false;
  PAGE_NAMES.forEach(function (name) {
    byId('page-' + name).hidden = true;
  });
  if (window.scrollTo) window.scrollTo(0, 0);
}

function startGameFromHome() {
  document.body.classList.remove('home-screen-active');
  navigateToPage('game');
}

function navigateToPage(pageName) {
  if (PAGE_NAMES.indexOf(pageName) === -1) return;
  document.body.classList.remove('home-screen-active');
  byId('page-home').hidden = true;
  activePage = pageName;
  PAGE_NAMES.forEach(function (name) {
    const page = byId('page-' + name);
    const navButton = byId('nav-' + name);
    const active = name === pageName;
    page.className = 'page' + (active ? ' active' : '');
    page.hidden = !active;
    navButton.className = 'nav-btn' + (active ? ' active' : '');
    if (active) navButton.setAttribute('aria-current', 'page');
    else navButton.removeAttribute('aria-current');
  });
  // Pages that show live numbers are refreshed when opened
  if (pageName === 'clues') renderCluesPage();
  if (pageName === 'progress') renderProgress();
  if (pageName === 'colors') renderColorShop();
  if (window.scrollTo) window.scrollTo(0, 0);
}

function openSettings() {
  const body = makeElement('div', 'settings-body');
  const soundText = function () { return state.soundOn ? '🔊 Sound is ON (tap to turn off)' : '🔇 Sound is OFF (tap to turn on)'; };
  const soundButton = makeElement('button', 'btn ghost wide', soundText());
  soundButton.type = 'button';
  soundButton.setAttribute('data-sound', 'custom');
  soundButton.addEventListener('click', function () {
    toggleSound();
    soundButton.textContent = soundText();
  });
  body.appendChild(soundButton);

  const resetButton = makeElement('button', 'btn danger wide', 'Reset all progress');
  resetButton.type = 'button';
  resetButton.addEventListener('click', function () {
    closeModal();
    confirmResetProgress();
  });
  body.appendChild(resetButton);

  openModal({ title: 'Settings', bodyNode: body, buttons: [{ label: 'Close', kind: 'primary' }] });
}

function confirmResetProgress() {
  openModal({
    title: 'Reset everything?',
    message: 'This erases your coins, unlocked colours, history and the current picture. It cannot be undone.',
    buttons: [
      { label: 'Keep my progress', kind: 'ghost' },
      { label: 'Yes, reset', kind: 'danger', onClick: resetProgress }
    ]
  });
}

function resetProgress() {
  try { window.localStorage.removeItem(STORAGE_KEY); } catch (error) { /* ignore */ }
  const keepSound = state.soundOn;
  state = createDefaultState();
  state.soundOn = keepSound;
  startNewRound();
  resetPuzzle(state.round.order[0]);
  saveGameState();
  renderSketch();
  renderAll();
  navigateToPage('game');
  showToast('Progress reset. Fresh start!', 'info');
}

// Letter keys on a computer keyboard also work (the on-screen keypad is the main input).
function handlePhysicalKey(event) {
  if (activePage !== 'game' || isModalOpen()) return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (typeof event.key === 'string' && /^[a-zA-Z]$/.test(event.key)) guessLetter(event.key);
}

function bindEvents() {
  PAGE_NAMES.forEach(function (name) {
    byId('nav-' + name).addEventListener('click', function () { navigateToPage(name); });
  });
  byId('start-game-btn').addEventListener('click', startGameFromHome);
  byId('home-btn').addEventListener('click', showHomePage);
  byId('sound-toggle').addEventListener('click', toggleSound);
  byId('sound-toggle').setAttribute('data-sound', 'custom');
  byId('settings-btn').addEventListener('click', openSettings);
  byId('next-btn').addEventListener('click', nextPicture);
  byId('modal').addEventListener('click', function (event) { if (event.target === byId('modal')) closeModal(); });

  // Sound unlock for mobile browsers
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (name) {
    document.addEventListener(name, unlockAudioOnFirstTouch, { passive: true });
  });
  // General button-click sound (buttons that play their own sound are marked data-sound)
  document.addEventListener('click', function (event) {
    const target = event.target;
    const button = target && target.closest ? target.closest('button') : null;
    if (button && !button.getAttribute('data-sound') && !button.disabled) playSound('click');
  });
  document.addEventListener('keydown', handlePhysicalKey);
}

function initializeGame() {
  buildPuzzleLibrary();
  if (PUZZLES.length === 0) {
    console.error('No puzzles were loaded. Is puzzles.js included before script.js?');
    return;
  }
  state = loadSavedState();
  repairRound();
  if (!state.puzzle) {
    resetPuzzle(state.round.order[state.round.position]);
  }
  Events();
  renderSketch();
  renderAll();
  saveGameState();
  showHomePage();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeGame);
} else {
  initializeGame();
}
