// Ember Ledger — the foe's brain: one telegraphed intent at a time.
// Every intent is shown to the player a full turn ahead (attack X, guard,
// charge → heavy blow, mend), so each hand is a decision: race it, shield
// it, or heal through it. The foe reacts to the board — it guards when hurt,
// mends when desperate, and charges only when the player looks comfortable.

export function chooseFoeIntent(run, previousIntent = null) {
  const battle = run.battle;
  const foe = battle.foe;
  const foeHpFrac = battle.foeHp / foe.hp;
  const playerHpFrac = run.playerHp / 28;

  // A charge always pays off next turn as the heavy blow — no surprises.
  if (previousIntent && previousIntent.kind === 'charge') {
    return { kind: 'heavy', amount: foe.attack * foe.chargeMul };
  }

  const weights = [
    { kind: 'attack', amount: foe.attack + Math.floor(battle.turn / 4), weight: 46 },
    { kind: 'guard', amount: foe.guard, weight: foeHpFrac < 0.55 ? 30 : 16 },
    { kind: 'charge', amount: 0, weight: playerHpFrac > 0.45 && battle.turn >= 2 ? 18 : 6 },
    { kind: 'heal', amount: foe.heal, weight: foeHpFrac < 0.4 ? 26 : 0 },
  ];

  // Never guard twice in a row, never charge back-to-back into a charge.
  for (const option of weights) {
    if (previousIntent && option.kind === previousIntent.kind && option.kind !== 'attack') {
      option.weight = 0;
    }
  }

  const total = weights.reduce((sum, option) => sum + option.weight, 0);
  let roll = Math.random() * total;
  for (const option of weights) {
    roll -= option.weight;
    if (roll <= 0) return { kind: option.kind, amount: option.amount };
  }
  return { kind: 'attack', amount: foe.attack };
}

export function foeIntentLabel(intent) {
  switch (intent.kind) {
    case 'attack': return `Strike ${intent.amount}`;
    case 'heavy': return `HEAVY BLOW ${intent.amount}`;
    case 'guard': return `Guard +${intent.amount} shield`;
    case 'heal': return `Mend ${intent.amount} HP`;
    case 'charge': return 'Charging…';
    default: return 'Watching';
  }
}

export function foeIntentAdvice(intent) {
  switch (intent.kind) {
    case 'attack': return 'Shield with Tide, or race the damage.';
    case 'heavy': return 'Brace! Stack shield or finish the foe now.';
    case 'guard': return 'Strike hard before the shield rises.';
    case 'heal': return 'Burst now — do not let the mend land free.';
    case 'charge': return 'A heavy blow is coming next turn.';
    default: return '';
  }
}

export function foeIntentIcon(intent) {
  // Simple bold glyphs drawn as SVG paths in the intent banner.
  switch (intent.kind) {
    case 'attack':
    case 'heavy':
      return 'M14 86 L74 26 L86 14 L80 34 L88 42 L66 44 L26 84 Z M60 18 L82 40 L74 48 L52 26 Z'; // crossed blade
    case 'guard':
      return 'M50 6 L84 16 V48 C84 72 68 88 50 96 C32 88 16 72 16 48 V16 Z'; // shield
    case 'heal':
      return 'M42 12 H58 V42 H88 V58 H58 V88 H42 V58 H12 V42 H42 Z'; // cross
    case 'charge':
      return 'M56 4 L22 56 H44 L36 96 L78 40 H54 Z'; // lightning
    default:
      return 'M50 20 A30 30 0 1 0 50 80 A30 30 0 1 0 50 20 Z';
  }
}
