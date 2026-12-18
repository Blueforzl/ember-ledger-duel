// Ember Ledger — match state and turn flow.
// The heart of the game: playing cards of one suit in a row builds a combo
// chain (×2, then ×3) that multiplies power; switching suit resets it.
// Star cards are wild — they extend any chain instead of breaking it.

import { FOES, buildPlayerDeck } from './cards.js';
import { chooseFoeIntent, foeIntentLabel } from './ai.js';

export const PLAYER_MAX_HP = 28;
export const HAND_SIZE = 5;
export const MAX_CHAIN = 3;

export function shuffledDeck(rng = Math.random) {
  const deck = buildPlayerDeck();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function createRun() {
  return {
    screen: 'title', // title | battle | stageClear | victory | defeat
    stageIndex: 0,
    playerHp: PLAYER_MAX_HP,
    totalTurns: 0,
    cardsPlayed: 0,
    bestCombo: 1,
    damageDealt: 0,
    battle: null,
  };
}

export function startStage(run, stageIndex) {
  const foe = FOES[stageIndex];
  run.stageIndex = stageIndex;
  run.screen = 'battle';
  const battle = {
    foe,
    foeHp: foe.hp,
    foeShield: 0,
    foeHandCount: foe.handSize,
    playerShield: 0,
    energy: 3,
    maxEnergy: 3,
    turn: 1,
    deck: shuffledDeck(),
    discardPile: [],
    hand: [],
    chainSuit: null, // suit of the current combo chain
    chain: 0, // cards played in a row of that suit (multiplier = min(chain, 3))
    redrawUsed: false,
    redrawMode: false,
    intent: null,
    lastPlayed: [], // {card, who} most recent first, shown on the table
    log: `${foe.name} opens the ledger. Your move.`,
    busy: false,
  };
  run.battle = battle;
  drawCards(run, HAND_SIZE);
  battle.intent = chooseFoeIntent(run);
  return battle;
}

// Multiplier a card would get if played right now, without playing it.
export function previewMultiplier(battle, card) {
  if (battle.chain === 0) return 1;
  if (card.suit === 'star' || card.suit === battle.chainSuit) {
    return Math.min(battle.chain + 1, MAX_CHAIN);
  }
  return 1;
}

export const MAX_HAND = 7;

export function drawCards(run, count) {
  const battle = run.battle;
  for (let i = 0; i < count && battle.hand.length < MAX_HAND; i++) {
    if (battle.deck.length === 0) {
      battle.deck = battle.discardPile;
      battle.discardPile = [];
      for (let k = battle.deck.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [battle.deck[k], battle.deck[j]] = [battle.deck[j], battle.deck[k]];
      }
      if (battle.deck.length === 0) return;
    }
    battle.hand.push(battle.deck.pop());
  }
}

// Damage eats shield first; returns {shieldLost, hpLost} for floaters.
export function applyDamage(target, amount) {
  const shieldLost = Math.min(target.shield, amount);
  target.shield -= shieldLost;
  const hpLost = amount - shieldLost;
  target.hp = Math.max(0, target.hp - hpLost);
  return { shieldLost, hpLost };
}

function foeTarget(battle) {
  return {
    get shield() { return battle.foeShield; },
    set shield(v) { battle.foeShield = v; },
    get hp() { return battle.foeHp; },
    set hp(v) { battle.foeHp = v; },
  };
}

function playerTarget(run) {
  return {
    get shield() { return run.battle.playerShield; },
    set shield(v) { run.battle.playerShield = v; },
    get hp() { return run.playerHp; },
    set hp(v) { run.playerHp = v; },
  };
}

// Play hand[index]. Returns an event list the renderer turns into floaters,
// shakes and sounds: {type:'damage'|'shield'|'heal'|'draw'|'combo', ...}
export function playCard(run, index) {
  const battle = run.battle;
  const card = battle.hand[index];
  if (!card || battle.busy || card.cost > battle.energy) return null;
  battle.energy -= card.cost;
  battle.hand.splice(index, 1);
  battle.discardPile.push(card);
  run.cardsPlayed++;

  // Combo chain bookkeeping: same suit (or wild Star) extends, switch resets.
  if (battle.chain === 0) {
    battle.chainSuit = card.suit === 'star' ? null : card.suit;
    battle.chain = 1;
  } else if (card.suit === 'star') {
    battle.chain += 1;
  } else if (battle.chainSuit === null || card.suit === battle.chainSuit) {
    battle.chainSuit = card.suit;
    battle.chain += 1;
  } else {
    battle.chainSuit = card.suit;
    battle.chain = 1;
  }
  const mult = Math.min(battle.chain, MAX_CHAIN);
  run.bestCombo = Math.max(run.bestCombo, mult);

  const events = [{ type: 'play', card, mult }];
  if (mult >= 2) events.push({ type: 'combo', mult, suit: card.suit });
  const power = card.power * mult;

  const dealDamage = (amount) => {
    const hit = applyDamage(foeTarget(battle), amount);
    run.damageDealt += hit.hpLost;
    events.push({ type: 'damage', who: 'foe', amount, ...hit });
  };
  const gainShield = (amount) => {
    battle.playerShield += amount;
    events.push({ type: 'shield', who: 'player', amount });
  };
  const heal = (amount) => {
    const healed = Math.min(amount, PLAYER_MAX_HP - run.playerHp);
    run.playerHp += healed;
    events.push({ type: 'heal', who: 'player', amount: healed });
  };

  switch (card.kind) {
    case 'damage': dealDamage(power); break;
    case 'shield': gainShield(power); break;
    case 'heal': heal(power); break;
    case 'draw': drawCards(run, card.power); events.push({ type: 'draw', amount: card.power }); break;
    case 'shieldDraw':
      gainShield(power); drawCards(run, 1); events.push({ type: 'draw', amount: 1 }); break;
    case 'healShield': heal(power); gainShield(5 * mult); break;
    case 'damageHeal': dealDamage(power); heal(3 * mult); break;
    case 'energyDraw':
      battle.energy += 1; drawCards(run, 1);
      events.push({ type: 'energy', amount: 1 }, { type: 'draw', amount: 1 }); break;
    case 'surge':
      battle.chain += 1; // Constellation feeds the chain an extra step
      drawCards(run, 1); events.push({ type: 'draw', amount: 1 }); break;
  }

  battle.lastPlayed.unshift({ card, who: 'player', mult });
  battle.lastPlayed = battle.lastPlayed.slice(0, 3);
  battle.log = mult >= 2
    ? `${card.name} lands at ×${mult} combo!`
    : `You play ${card.name}.`;

  if (battle.foeHp <= 0) finishStage(run, true);
  return events;
}

// Once per turn: throw a card away and draw a replacement.
export function redrawCard(run, index) {
  const battle = run.battle;
  if (battle.redrawUsed || battle.busy || !battle.hand[index]) return null;
  const [thrown] = battle.hand.splice(index, 1);
  battle.discardPile.push(thrown);
  battle.redrawUsed = true;
  battle.redrawMode = false;
  drawCards(run, 1);
  battle.log = `You redraw ${thrown.name}.`;
  return { type: 'draw', amount: 1 };
}

// End the player's turn: the foe executes its telegraphed intent, then a new
// intent is rolled and the player refills energy and hand.
export function endPlayerTurn(run) {
  const battle = run.battle;
  if (battle.busy || run.screen !== 'battle') return [];
  const events = [];
  const intent = battle.intent;

  if (intent.kind === 'attack' || intent.kind === 'heavy') {
    const hit = applyDamage(playerTarget(run), intent.amount);
    events.push({ type: 'damage', who: 'player', amount: intent.amount, ...hit });
    battle.log = `${battle.foe.name} strikes for ${intent.amount}.`;
  } else if (intent.kind === 'guard') {
    battle.foeShield += intent.amount;
    events.push({ type: 'shield', who: 'foe', amount: intent.amount });
    battle.log = `${battle.foe.name} raises ${intent.amount} shield.`;
  } else if (intent.kind === 'heal') {
    const healed = Math.min(intent.amount, battle.foe.hp - battle.foeHp);
    battle.foeHp += healed;
    events.push({ type: 'heal', who: 'foe', amount: healed });
    battle.log = `${battle.foe.name} mends ${healed} HP.`;
  } else if (intent.kind === 'charge') {
    events.push({ type: 'charge', who: 'foe' });
    battle.log = `${battle.foe.name} is charging a heavy blow — shield up!`;
  }
  battle.foeHandCount = Math.max(1, battle.foe.handSize - 1 + Math.floor(Math.random() * 3));

  if (run.playerHp <= 0) {
    finishStage(run, false);
    return events;
  }

  // New player turn: energy cap grows by 1 (to 7), chain and redraw reset.
  battle.turn++;
  run.totalTurns++;
  battle.maxEnergy = Math.min(7, battle.maxEnergy + 1);
  battle.energy = battle.maxEnergy;
  battle.chain = 0;
  battle.chainSuit = null;
  battle.redrawUsed = false;
  battle.redrawMode = false;
  drawCards(run, Math.max(0, HAND_SIZE - battle.hand.length));
  battle.intent = chooseFoeIntent(run, intent);
  battle.log += ` Next: ${foeIntentLabel(battle.intent)}.`;
  events.push({ type: 'newTurn' });
  return events;
}

export function finishStage(run, won) {
  if (!won) {
    run.screen = 'defeat';
  } else if (run.stageIndex >= FOES.length - 1) {
    run.screen = 'victory';
  } else {
    run.screen = 'stageClear';
  }
}

export function advanceAfterClear(run) {
  // A breather between stages: mend a little before the next foe.
  run.playerHp = Math.min(PLAYER_MAX_HP, run.playerHp + 6);
  startStage(run, run.stageIndex + 1);
}

export function runSummary(run) {
  return {
    stagesCleared: run.screen === 'victory' ? FOES.length : run.stageIndex,
    totalTurns: run.totalTurns + (run.battle ? run.battle.turn : 0),
    cardsPlayed: run.cardsPlayed,
    bestCombo: run.bestCombo,
    damageDealt: run.damageDealt,
  };
}
