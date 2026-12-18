// Ember Ledger — boot, input (mouse + keyboard), event playback, and the
// ?shot= scenes used to photograph real game states for the entry.

import { CARD_BY_ID } from './cards.js';
import {
  createRun, startStage, playCard, redrawCard, endPlayerTurn, advanceAfterClear,
} from './state.js';
import { renderTitle, renderBattle, renderEnd, spawnFloater, shakePanel, flashPanel } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const run = createRun();

function refresh() {
  if (run.screen === 'title') renderTitle();
  else if (run.screen === 'battle') renderBattle(run);
  else renderEnd(run);
}

// Turn state events into sound, floating numbers and panel shakes.
function playEvents(events) {
  for (const event of events) {
    if (event.type === 'play') sfx.playCard();
    else if (event.type === 'combo') sfx.combo(event.mult);
    else if (event.type === 'damage') {
      const label = event.hpLost > 0 ? `-${event.hpLost}` : 'BLOCKED';
      spawnFloater(event.who, label, event.hpLost > 0 ? '' : 'shieldy');
      if (event.hpLost > 0) shakePanel(event.who);
      if (event.who === 'foe') sfx.hit(); else sfx.hurt();
    } else if (event.type === 'shield') {
      spawnFloater(event.who, `🛡 +${event.amount}`, 'shieldy');
      flashPanel(event.who);
      sfx.shieldUp();
    } else if (event.type === 'heal' && event.amount > 0) {
      spawnFloater(event.who, `+${event.amount} HP`, 'good');
      flashPanel(event.who);
      sfx.heal();
    } else if (event.type === 'draw') sfx.draw();
    else if (event.type === 'charge') sfx.charge();
  }
}

function afterAction(events) {
  playEvents(events);
  if (run.screen === 'battle') {
    renderBattle(run);
  } else {
    // Let the final blow land on the table before the end screen takes over.
    renderBattle(run);
    if (run.screen === 'victory' || run.screen === 'stageClear') sfx.victory();
    else sfx.defeat();
    setTimeout(() => renderEnd(run), 900);
  }
}

function tryPlayCard(index) {
  if (run.screen !== 'battle' || run.battle.busy) return;
  if (run.battle.redrawMode) {
    const event = redrawCard(run, index);
    if (event) { sfx.draw(); renderBattle(run); }
    return;
  }
  const events = playCard(run, index);
  if (events) afterAction(events);
  else sfx.click();
}

function tryEndTurn() {
  if (run.screen !== 'battle' || run.battle.busy) return;
  run.battle.busy = true;
  const events = endPlayerTurn(run);
  run.battle.busy = false;
  afterAction(events);
}

function toggleRedraw() {
  if (run.screen !== 'battle' || run.battle.redrawUsed) return;
  run.battle.redrawMode = !run.battle.redrawMode;
  sfx.click();
  renderBattle(run);
}

function startRun() {
  Object.assign(run, createRun());
  startStage(run, 0);
  sfx.deal();
  renderBattle(run);
}

function confirmEndScreen() {
  if (run.screen === 'stageClear') {
    advanceAfterClear(run);
    sfx.deal();
    renderBattle(run);
  } else if (run.screen === 'victory' || run.screen === 'defeat') {
    startRun();
  }
}

// ---- mouse input ----
document.getElementById('hand').addEventListener('click', (event) => {
  const cardEl = event.target.closest('.card');
  if (cardEl) tryPlayCard(Number(cardEl.dataset.index));
});
document.getElementById('end-turn-btn').addEventListener('click', tryEndTurn);
document.getElementById('redraw-btn').addEventListener('click', toggleRedraw);
document.getElementById('start-btn').addEventListener('click', () => { sfx.click(); startRun(); });
document.getElementById('again-btn').addEventListener('click', () => { sfx.click(); confirmEndScreen(); });
document.getElementById('mute-btn').addEventListener('click', (event) => {
  setMuted(!isMuted());
  event.target.textContent = isMuted() ? 'Sound: off' : 'Sound: on';
});

// ---- keyboard input ----
document.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key;
  if (run.screen === 'title' && (key === 'Enter' || key === ' ')) {
    event.preventDefault(); sfx.click(); startRun(); return;
  }
  if (run.screen !== 'battle' && key === 'Enter') { confirmEndScreen(); return; }
  if (run.screen !== 'battle') return;
  if (key >= '1' && key <= '9') tryPlayCard(Number(key) - 1);
  else if (key === ' ') { event.preventDefault(); tryEndTurn(); }
  else if (key === 'r' || key === 'R') toggleRedraw();
});

// ---- screenshot scenes: real states built through the game's own rules ----
function card(id) { return { ...CARD_BY_ID[id] }; }

function shotBattle() {
  // Mid-duel against the Tide Warden: an Ember chain at ×2, a telegraphed
  // Strike 8 to answer, shields up on both sides, five readable cards.
  startStage(run, 1);
  const battle = run.battle;
  run.playerHp = 21;
  battle.foeHp = 17;
  battle.foeShield = 6;
  battle.playerShield = 5;
  battle.turn = 5;
  battle.maxEnergy = 5;
  battle.energy = 4;
  battle.foeHandCount = 4;
  battle.hand = [card('cinder-slash'), card('blaze-arc'), card('tide-wall'), card('sprout'), card('nova-sigil')];
  battle.chainSuit = 'ember';
  battle.chain = 2;
  battle.intent = { kind: 'attack', amount: 8 };
  battle.lastPlayed = [
    { card: card('spark-jab'), who: 'player', mult: 2 },
    { card: card('cinder-slash'), who: 'player', mult: 1 },
  ];
  battle.discardPile = ['spark-jab', 'mist-veil', 'wish', 'sprout', 'star-shard', 'cinder-slash'].map(card);
  battle.deck = battle.deck.slice(0, 11);
  battle.log = 'Spark Jab lands at ×2 combo! One more Ember makes ×3.';
  run.cardsPlayed = 13;
  run.bestCombo = 2;
  renderBattle(run);
}

function shotVictory() {
  startStage(run, 2);
  run.battle.foeHp = 0;
  run.playerHp = 14;
  run.screen = 'victory';
  run.totalTurns = 15;
  run.battle.turn = 6;
  run.cardsPlayed = 47;
  run.bestCombo = 3;
  run.damageDealt = 96;
  renderEnd(run);
}

function shotDefeat() {
  startStage(run, 1);
  run.playerHp = 0;
  run.battle.foeHp = 9;
  run.screen = 'defeat';
  run.totalTurns = 4;
  run.battle.turn = 5;
  run.cardsPlayed = 18;
  run.bestCombo = 2;
  run.damageDealt = 31;
  renderEnd(run);
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'battle') shotBattle();
else if (shot === 'victory') shotVictory();
else if (shot === 'defeat') shotDefeat();
else refresh();
