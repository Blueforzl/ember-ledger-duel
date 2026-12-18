// Ember Ledger — card catalogue: the four suits, every card, and the three foes.
// Suits are told apart by colour AND shape (flame, droplet, leaf, star), never by text alone.

export const SUITS = {
  ember: {
    id: 'ember',
    name: 'Ember',
    role: 'Attack',
    color: '#ff7a2f',
    deep: '#8a2f08',
    glow: 'rgba(255,122,47,.55)',
    // A teardrop flame.
    icon: 'M50 4 C58 22 78 34 78 58 A28 28 0 1 1 22 58 C22 40 34 32 40 20 C44 30 48 34 52 36 C50 24 48 14 50 4 Z',
  },
  tide: {
    id: 'tide',
    name: 'Tide',
    role: 'Shield · Draw',
    color: '#2fb6ff',
    deep: '#0a4a73',
    glow: 'rgba(47,182,255,.55)',
    // A water droplet.
    icon: 'M50 4 C62 26 80 42 80 62 A30 30 0 1 1 20 62 C20 42 38 26 50 4 Z',
  },
  grove: {
    id: 'grove',
    name: 'Grove',
    role: 'Heal · Grow',
    color: '#3fd97e',
    deep: '#0d5c31',
    glow: 'rgba(63,217,126,.5)',
    // A leaf with a stem vein.
    icon: 'M84 14 C50 16 22 34 18 72 C17 82 20 88 24 86 C58 80 84 52 84 14 Z M24 84 C36 58 54 38 78 24 L72 30 C52 44 38 62 28 86 Z',
  },
  star: {
    id: 'star',
    name: 'Star',
    role: 'Wild · Combo',
    color: '#b388ff',
    deep: '#4a2480',
    glow: 'rgba(179,136,255,.55)',
    // A five-point star; Star cards are wild and keep any combo chain alive.
    icon: 'M50 4 L61 38 L97 38 L68 59 L79 94 L50 72 L21 94 L32 59 L3 38 L39 38 Z',
  },
};

export const SUIT_ORDER = ['ember', 'tide', 'grove', 'star'];

// kind: damage | shield | heal | draw | energy | surge (combo + draw)
// power scales with the combo multiplier; draw and energy do not.
export const CARDS = [
  // Ember — raw attack.
  { id: 'spark-jab', suit: 'ember', name: 'Spark Jab', cost: 1, kind: 'damage', power: 3, text: 'Deal 3 damage.' },
  { id: 'cinder-slash', suit: 'ember', name: 'Cinder Slash', cost: 2, kind: 'damage', power: 6, text: 'Deal 6 damage.' },
  { id: 'blaze-arc', suit: 'ember', name: 'Blaze Arc', cost: 3, kind: 'damage', power: 9, text: 'Deal 9 damage.' },
  { id: 'inferno-ledger', suit: 'ember', name: 'Inferno Ledger', cost: 4, kind: 'damage', power: 13, text: 'Deal 13 damage. Settle the account.' },

  // Tide — shield first, cards second.
  { id: 'mist-veil', suit: 'tide', name: 'Mist Veil', cost: 1, kind: 'shield', power: 4, text: 'Gain 4 shield.' },
  { id: 'tide-wall', suit: 'tide', name: 'Tide Wall', cost: 2, kind: 'shield', power: 8, text: 'Gain 8 shield.' },
  { id: 'deep-current', suit: 'tide', name: 'Deep Current', cost: 1, kind: 'draw', power: 2, text: 'Draw 2 cards.' },
  { id: 'floodgate', suit: 'tide', name: 'Floodgate', cost: 3, kind: 'shieldDraw', power: 10, text: 'Gain 10 shield. Draw 1.' },

  // Grove — heal and outlast.
  { id: 'sprout', suit: 'grove', name: 'Sprout', cost: 1, kind: 'heal', power: 4, text: 'Heal 4 HP.' },
  { id: 'bloom-guard', suit: 'grove', name: 'Bloom Guard', cost: 2, kind: 'healShield', power: 3, text: 'Heal 3 HP. Gain 5 shield.' },
  { id: 'seed-burst', suit: 'grove', name: 'Seed Burst', cost: 2, kind: 'damageHeal', power: 4, text: 'Deal 4 damage. Heal 3 HP.' },
  { id: 'ancient-root', suit: 'grove', name: 'Ancient Root', cost: 3, kind: 'heal', power: 9, text: 'Heal 9 HP.' },

  // Star — wild suit: never breaks a combo chain, and feeds it.
  { id: 'star-shard', suit: 'star', name: 'Star Shard', cost: 1, kind: 'damage', power: 3, text: 'Wild. Deal 3 damage.' },
  { id: 'wish', suit: 'star', name: 'Wish', cost: 0, kind: 'energyDraw', power: 1, text: 'Wild. Gain 1 energy. Draw 1.' },
  { id: 'constellation', suit: 'star', name: 'Constellation', cost: 2, kind: 'surge', power: 1, text: 'Wild. Combo +1 step. Draw 1.' },
  { id: 'nova-sigil', suit: 'star', name: 'Nova Sigil', cost: 3, kind: 'damage', power: 7, text: 'Wild. Deal 7 damage.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((card) => [card.id, card]));

// The player's 24-card ledger: two copies of the cheap workhorses, one of each finisher.
export function buildPlayerDeck() {
  const recipe = [
    'spark-jab', 'spark-jab', 'cinder-slash', 'cinder-slash', 'blaze-arc', 'inferno-ledger',
    'mist-veil', 'mist-veil', 'tide-wall', 'tide-wall', 'deep-current', 'floodgate',
    'sprout', 'sprout', 'bloom-guard', 'seed-burst', 'seed-burst', 'ancient-root',
    'star-shard', 'star-shard', 'wish', 'constellation', 'nova-sigil', 'cinder-slash',
  ];
  return recipe.map((id) => ({ ...CARD_BY_ID[id] }));
}

// Three foes in rising order. attack is the base intent hit; chargeMul is the
// telegraphed heavy blow after a Charge turn, so the player can always answer it.
export const FOES = [
  {
    name: 'Ember Acolyte', title: 'Stage 1 · The Spark Tender', suit: 'ember',
    hp: 20, attack: 5, guard: 6, chargeMul: 2, heal: 4, handSize: 3,
    flavour: 'A novice who tends the first flame and swings it like a broom.',
  },
  {
    name: 'Tide Warden', title: 'Stage 2 · Keeper of the Floodgate', suit: 'tide',
    hp: 27, attack: 7, guard: 10, chargeMul: 2, heal: 6, handSize: 4,
    flavour: 'She reads your ledger like a tide table — and answers in water.',
  },
  {
    name: 'Star Tyrant', title: 'Stage 3 · The Final Account', suit: 'star',
    hp: 35, attack: 9, guard: 12, chargeMul: 2, heal: 8, handSize: 5,
    flavour: 'Every debt in the ledger comes due under his cold star.',
  },
];

export function suitIconSvg(suitId, size) {
  const suit = SUITS[suitId];
  return `<svg class="suit-icon" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><path d="${suit.icon}" fill="${suit.color}"/></svg>`;
}

// The big number printed on a card face: damage/shield/heal power, or draw count.
export function cardBigNumber(card) {
  if (card.kind === 'draw') return `+${card.power}`;
  if (card.kind === 'energyDraw') return '+1';
  if (card.kind === 'surge') return '×+1';
  return String(card.power);
}

export function cardKindLabel(card) {
  return {
    damage: 'DAMAGE', shield: 'SHIELD', heal: 'HEAL', draw: 'DRAW',
    shieldDraw: 'SHIELD', healShield: 'HEAL', damageHeal: 'STRIKE',
    energyDraw: 'ENERGY', surge: 'COMBO',
  }[card.kind];
}
