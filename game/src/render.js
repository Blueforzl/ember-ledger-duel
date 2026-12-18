// Ember Ledger — DOM rendering: screens, fighter panels, the foe's hand and
// intent banner, the combo meter, the player's big readable hand, floaters.

import { SUITS, SUIT_ORDER, suitIconSvg, cardBigNumber, cardKindLabel } from './cards.js';
import { PLAYER_MAX_HP, previewMultiplier, runSummary } from './state.js';
import { foeIntentLabel, foeIntentAdvice, foeIntentIcon } from './ai.js';

const $ = (id) => document.getElementById(id);

function suitVars(suitId) {
  const suit = SUITS[suitId];
  return `--suit:${suit.color};--deep:${suit.deep};--glow:${suit.glow}`;
}

export function showScreen(name) {
  for (const screen of document.querySelectorAll('.screen')) {
    screen.classList.toggle('active', screen.id === `screen-${name}`);
  }
}

export function renderTitle() {
  $('suit-legend').innerHTML = SUIT_ORDER.map((suitId) => {
    const suit = SUITS[suitId];
    return `<div class="legend-card" style="${suitVars(suitId)}">
      ${suitIconSvg(suitId, 62)}
      <div class="suit-name">${suit.name.toUpperCase()}</div>
      <div class="suit-role">${suit.role}</div>
    </div>`;
  }).join('');
  showScreen('title');
}

function fighterPanelHtml({ suitId, name, title, hp, maxHp, shield, isPlayer, energy, maxEnergy }) {
  const pct = Math.max(0, Math.round((hp / maxHp) * 100));
  const orbs = isPlayer
    ? `<div class="energy-line">${Array.from({ length: maxEnergy }, (_, i) =>
        `<span class="energy-orb${i < energy ? '' : ' spent'}"></span>`).join('')}
       <span class="energy-text">${energy}/${maxEnergy}</span></div>`
    : '';
  return `
    <div class="fighter-sigil">${suitIconSvg(suitId, 48)}</div>
    <div>
      <div class="fighter-name">${name}</div>
      <div class="fighter-title">${title}</div>
      <div class="hp-line">
        <span class="hp-big">${hp}</span><span class="hp-max">/ ${maxHp} HP</span>
        ${shield > 0 ? `<span class="shield-chip">🛡 ${shield}</span>` : ''}
      </div>
      <div class="hp-bar"><div class="hp-fill${isPlayer ? ' player' : ''}" style="width:${pct}%"></div></div>
      ${orbs}
    </div>`;
}

function cardHtml(card, index, battle) {
  const affordable = card.cost <= battle.energy;
  const mult = previewMultiplier(battle, card);
  const showBadge = affordable && mult >= 2;
  const classes = [
    'card',
    affordable ? 'playable' : 'unaffordable',
    battle.redrawMode ? 'redraw-target' : '',
  ].join(' ');
  return `<button class="${classes}" data-index="${index}" style="${suitVars(card.suit)};--deal-delay:${index * 0.07}s"
      aria-label="${card.name}, cost ${card.cost}, ${card.text}">
    <span class="card-cost">${card.cost}</span>
    ${showBadge ? `<span class="combo-badge">COMBO ×${mult}</span>` : ''}
    <span class="card-suit-row">${suitIconSvg(card.suit, 26)}<span class="card-suit-name">${SUITS[card.suit].name.toUpperCase()}</span></span>
    <span class="card-big-num">${cardBigNumber(card)}</span>
    <span class="card-kind">${cardKindLabel(card)}</span>
    <span class="card-name">${card.name}</span>
    <span class="card-text">${card.text}</span>
    <span class="card-key">KEY ${index + 1}</span>
  </button>`;
}

export function renderBattle(run) {
  const battle = run.battle;
  const foe = battle.foe;
  showScreen('battle');

  $('stage-name').textContent = foe.title;
  $('turn-meta').innerHTML = `Turn <b>${battle.turn}</b> · Stage <b>${run.stageIndex + 1} / 3</b>`;

  const foePanel = $('foe-panel');
  foePanel.style.cssText = suitVars(foe.suit);
  foePanel.innerHTML = fighterPanelHtml({
    suitId: foe.suit, name: foe.name, title: foe.flavour,
    hp: battle.foeHp, maxHp: foe.hp, shield: battle.foeShield, isPlayer: false,
  });

  $('foe-hand-label').textContent = `${foe.name.toUpperCase()}'S HAND · ${battle.foeHandCount} CARDS`;
  $('foe-hand').innerHTML = Array.from({ length: battle.foeHandCount }, (_, i) => {
    const tilt = (i - (battle.foeHandCount - 1) / 2) * 5;
    const lift = Math.abs(i - (battle.foeHandCount - 1) / 2) * 5;
    return `<div class="card-back" style="--tilt:${tilt}deg;--lift:${lift}px">✦</div>`;
  }).join('');

  const intent = battle.intent;
  const banner = $('intent-banner');
  banner.className = `intent-banner${intent.kind === 'guard' || intent.kind === 'heal' ? ' calm' : ''}${intent.kind === 'heavy' ? ' heavy' : ''}`;
  banner.innerHTML = `
    <svg class="intent-icon" width="62" height="62" viewBox="0 0 100 100" aria-hidden="true">
      <path d="${foeIntentIcon(intent)}" fill="#ffd9c9"/></svg>
    <div>
      <div class="intent-kicker">⚠ ${foe.name.toUpperCase()} INTENDS</div>
      <div class="intent-main">${foeIntentLabel(intent)}</div>
      <div class="intent-advice">${foeIntentAdvice(intent)}</div>
    </div>`;

  $('last-played').innerHTML = battle.lastPlayed.length === 0
    ? '<span class="zone-label">TABLE<br>IS CLEAR</span>'
    : `<span class="zone-label">LAST<br>PLAYED</span>` + battle.lastPlayed.map(({ card, mult }) => `
      <div class="mini-card" style="${suitVars(card.suit)}">
        ${suitIconSvg(card.suit, 24)}
        <span class="mini-num">${cardBigNumber(card)}${mult >= 2 ? `<small>×${mult}</small>` : ''}</span>
        <span class="mini-name">${card.name}</span>
      </div>`).join('');

  const comboBig = $('combo-big');
  const liveMult = Math.min(battle.chain, 3);
  if (battle.chain >= 1 && battle.chainSuit) {
    comboBig.className = 'combo-big live';
    comboBig.style.cssText = suitVars(battle.chainSuit);
    comboBig.textContent = `${SUITS[battle.chainSuit].name.toUpperCase()} COMBO ×${liveMult}`;
    $('combo-note').textContent = liveMult >= 3
      ? 'Chain maxed — keep the suit to hold ×3, or cash out and switch.'
      : `Play another ${SUITS[battle.chainSuit].name} (or a wild Star) for ×${liveMult + 1}. Switching suit resets.`;
  } else if (battle.chain >= 1) {
    comboBig.className = 'combo-big live';
    comboBig.style.cssText = suitVars('star');
    comboBig.textContent = `WILD CHAIN ×${liveMult}`;
    $('combo-note').textContent = 'A Star opened the chain — any suit continues it.';
  } else {
    comboBig.className = 'combo-big';
    comboBig.style.cssText = '';
    comboBig.textContent = 'COMBO ×1';
    $('combo-note').textContent = 'Same suit in a row multiplies power: ×2, then ×3.';
  }
  $('battle-log').textContent = battle.log;

  $('pile-counts').innerHTML =
    `Deck <b>${battle.deck.length}</b> cards<br>Discard <b>${battle.discardPile.length}</b> cards`;

  const playerPanel = $('player-panel');
  playerPanel.style.cssText = suitVars('ember');
  playerPanel.innerHTML = fighterPanelHtml({
    suitId: 'ember', name: 'Ledger-Keeper', title: 'That is you. Chain the suits.',
    hp: run.playerHp, maxHp: PLAYER_MAX_HP, shield: battle.playerShield,
    isPlayer: true, energy: battle.energy, maxEnergy: battle.maxEnergy,
  });

  const handEl = $('hand');
  handEl.className = `hand${battle.hand.length > 5 ? ' many' : ''}`;
  handEl.innerHTML = battle.hand.map((card, i) => cardHtml(card, i, battle)).join('');

  const redrawBtn = $('redraw-btn');
  redrawBtn.disabled = battle.redrawUsed;
  redrawBtn.className = `redraw-btn${battle.redrawMode ? ' armed' : ''}`;
  redrawBtn.textContent = battle.redrawUsed
    ? '↻ Redraw used this turn'
    : battle.redrawMode
      ? '↻ Click a card to redraw it…'
      : '↻ Redraw 1 card (R)';
}

// Floating combat text anchored over a fighter panel.
export function spawnFloater(who, text, toneClass) {
  const panel = $(who === 'foe' ? 'foe-panel' : 'player-panel');
  const rect = panel.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `floater ${toneClass}`;
  el.textContent = text;
  el.style.left = `${rect.left + rect.width / 2 + (Math.random() * 70 - 35)}px`;
  el.style.top = `${rect.top + rect.height / 2}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

export function shakePanel(who) {
  const panel = $(who === 'foe' ? 'foe-panel' : 'player-panel');
  panel.classList.remove('shake');
  void panel.offsetWidth; // restart the animation
  panel.classList.add('shake');
}

export function flashPanel(who) {
  const panel = $(who === 'foe' ? 'foe-panel' : 'player-panel');
  panel.classList.remove('flash-good');
  void panel.offsetWidth;
  panel.classList.add('flash-good');
}

const CONFETTI_COLORS = ['#ff7a2f', '#2fb6ff', '#3fd97e', '#b388ff', '#ffcf5a'];

export function renderEnd(run) {
  const summary = runSummary(run);
  const foe = run.battle ? run.battle.foe : null;
  showScreen('end');

  const confetti = $('confetti');
  confetti.innerHTML = '';
  if (run.screen === 'victory' || run.screen === 'stageClear') {
    confetti.innerHTML = Array.from({ length: 90 }, (_, i) => {
      const left = Math.random() * 100;
      const duration = 2.6 + Math.random() * 2.2;
      const delay = -Math.random() * duration; // already mid-fall when the screen opens
      const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      return `<i style="left:${left}%;background:${color};animation-delay:${delay}s;animation-duration:${duration}s"></i>`;
    }).join('');
  }

  const title = $('end-title');
  if (run.screen === 'victory') {
    $('end-kicker').textContent = 'THE LEDGER IS BALANCED';
    title.textContent = 'VICTORY';
    title.className = 'end-title win';
    $('end-sub').textContent = 'The Star Tyrant\'s account is settled in full. Every chain you built is written in ember and gold.';
    $('again-btn').textContent = '▶  PLAY AGAIN (Enter)';
  } else if (run.screen === 'stageClear') {
    $('end-kicker').textContent = `STAGE ${run.stageIndex + 1} CLEAR`;
    title.textContent = 'FOE FELLED';
    title.className = 'end-title win';
    $('end-sub').textContent = `${foe.name} is beaten. You mend 6 HP and turn the page — the next foe is already reading your ledger.`;
    $('again-btn').textContent = '▶  NEXT FOE (Enter)';
  } else {
    $('end-kicker').textContent = 'THE ACCOUNT IS OVERDRAWN';
    title.textContent = 'DEFEAT';
    title.className = 'end-title lose';
    $('end-sub').textContent = `${foe ? foe.name : 'The foe'} closes your ledger. Chain earlier, shield the telegraphed blows, and try again.`;
    $('again-btn').textContent = '↻  TRY AGAIN (Enter)';
  }

  $('stat-grid').innerHTML = [
    [summary.stagesCleared + ' / 3', 'STAGES CLEARED'],
    [summary.totalTurns, 'TURNS TAKEN'],
    [summary.cardsPlayed, 'CARDS PLAYED'],
    ['×' + summary.bestCombo, 'BEST COMBO'],
    [summary.damageDealt, 'DAMAGE DEALT'],
  ].map(([num, label]) => `<div class="stat-box"><div class="stat-num">${num}</div><div class="stat-label">${label}</div></div>`).join('');
}
