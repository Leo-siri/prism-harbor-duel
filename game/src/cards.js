// Prism Harbor card catalogue: four suits told apart by colour and shape.
export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', colour: '#ff7a45', deep: '#7a2b12', blurb: 'burns bright, hits hard' },
  tide: { name: 'Tide', glyph: '●', colour: '#35c4e8', deep: '#0d4a63', blurb: 'draws, shields, endures' },
  thorn: { name: 'Thorn', glyph: '◆', colour: '#7ee08a', deep: '#1d5c2a', blurb: 'guards and drains' },
  star: { name: 'Star', glyph: '✦', colour: '#ffd166', deep: '#7a5410', blurb: 'sparks and echoes' },
};

export const KEYWORDS = {
  guard: 'Guard — enemies must strike this first',
  ward: 'Ward — shrugs off the first hit',
  drain: 'Drain — heals you for its damage',
  spark: 'Spark — pings the foe when played',
  echo: 'Echo — draws a card when played',
  swift: 'Swift — strikes twice in combat',
};

// cost, power (attack), hull (health). Spells have power 0 and an effect.
export const CARDS = [
  { id: 'cinder-sprite', name: 'Cinder Sprite', suit: 'ember', cost: 1, power: 2, hull: 1, kind: 'crew', text: 'A grin made of sparks.', art: '✧' },
  { id: 'furnace-brute', name: 'Furnace Brute', suit: 'ember', cost: 4, power: 5, hull: 4, kind: 'crew', text: 'The boiler room walks.', art: '♨' },
  { id: 'ash-duelist', name: 'Ash Duelist', suit: 'ember', cost: 2, power: 3, hull: 2, kind: 'crew', text: 'Fences with a lit fuse.', art: '⚔' },
  { id: 'magma-turtle', name: 'Magma Turtle', suit: 'ember', cost: 3, power: 2, hull: 6, kind: 'crew', keywords: ['guard'], text: 'Slow. Very slow. Unmoved.', art: '🐢' },
  { id: 'flare-bombard', name: 'Flare Bombard', suit: 'ember', cost: 3, power: 0, hull: 0, kind: 'spell', effect: 'blast3', text: 'Deal 3 to every foe in a lane.', art: '✹' },
  { id: 'kindling', name: 'Kindling Pact', suit: 'ember', cost: 0, power: 0, hull: 0, kind: 'spell', effect: 'energy2', text: 'Gain 2 Lanterns this turn.', art: '♡' },
  { id: 'reef-singer', name: 'Reef Singer', suit: 'tide', cost: 2, power: 1, hull: 3, kind: 'crew', keywords: ['echo'], text: 'Her song pulls cards ashore.', art: '♪' },
  { id: 'harbor-warden', name: 'Harbor Warden', suit: 'tide', cost: 3, power: 2, hull: 5, kind: 'crew', keywords: ['guard', 'ward'], text: 'No ship passes unpaid.', art: '⚓' },
  { id: 'glass-eel', name: 'Glass Eel', suit: 'tide', cost: 1, power: 1, hull: 2, kind: 'crew', keywords: ['swift'], text: 'Here, gone, here again.', art: '∿' },
  { id: 'deep-leviathan', name: 'Deep Leviathan', suit: 'tide', cost: 6, power: 6, hull: 8, kind: 'crew', text: 'The harbor is its bathtub.', art: '🐋' },
  { id: 'riptide', name: 'Riptide', suit: 'tide', cost: 2, power: 0, hull: 0, kind: 'spell', effect: 'bounce', text: 'Wash the strongest foe back to hand.', art: '≋' },
  { id: 'still-water', name: 'Still Water', suit: 'tide', cost: 1, power: 0, hull: 0, kind: 'spell', effect: 'draw2', text: 'Draw 2 cards.', art: '○' },
  { id: 'briar-knight', name: 'Briar Knight', suit: 'thorn', cost: 3, power: 3, hull: 4, kind: 'crew', keywords: ['guard'], text: 'His armour grows back.', art: '♞' },
  { id: 'sap-vampire', name: 'Sap Vampire', suit: 'thorn', cost: 3, power: 3, hull: 3, kind: 'crew', keywords: ['drain'], text: 'Drinks the orchard dry.', art: '🦇' },
  { id: 'seedling', name: 'Seedling Scout', suit: 'thorn', cost: 1, power: 1, hull: 1, kind: 'crew', keywords: ['echo'], text: 'Small roots, long ears.', art: '🌱' },
  { id: 'elder-oak', name: 'Elder Oak', suit: 'thorn', cost: 5, power: 4, hull: 9, kind: 'crew', keywords: ['guard', 'drain'], text: 'It remembers every storm.', art: '🌳' },
  { id: 'overgrow', name: 'Overgrow', suit: 'thorn', cost: 2, power: 0, hull: 0, kind: 'spell', effect: 'buffLane', text: 'Your crew in a lane gain +2/+2.', art: '❀' },
  { id: 'mend-sails', name: 'Mend the Sails', suit: 'thorn', cost: 2, power: 0, hull: 0, kind: 'spell', effect: 'heal6', text: 'Restore 6 Hull to your ship.', art: '✚' },
  { id: 'comet-juggler', name: 'Comet Juggler', suit: 'star', cost: 2, power: 2, hull: 2, kind: 'crew', keywords: ['spark'], text: 'Never drops the third comet.', art: '☄' },
  { id: 'astral-fox', name: 'Astral Fox', suit: 'star', cost: 3, power: 4, hull: 2, kind: 'crew', keywords: ['swift'], text: 'Nine tails, all constellations.', art: '🦊' },
  { id: 'moon-moth', name: 'Moon Moth', suit: 'star', cost: 1, power: 1, hull: 3, kind: 'crew', keywords: ['ward'], text: 'Dust from a quieter sky.', art: '🦋' },
  { id: 'nova-herald', name: 'Nova Herald', suit: 'star', cost: 6, power: 7, hull: 5, kind: 'crew', keywords: ['spark'], text: 'Announces the end, politely.', art: '✺' },
  { id: 'starfall', name: 'Starfall', suit: 'star', cost: 4, power: 0, hull: 0, kind: 'spell', effect: 'starfall', text: 'Deal 2 to all foes, 4 to their ship.', art: '✦' },
  { id: 'wish', name: 'Pocket Wish', suit: 'star', cost: 1, power: 0, hull: 0, kind: 'spell', effect: 'wish', text: 'Draw a card. Gain 1 Lantern.', art: '☆' },
];

export const cardById = (id) => CARDS.find((c) => c.id === id);

export const LANES = [
  { id: 'dock', name: 'The Dock', icon: '⚓', note: 'Crew here gain +1 Hull' },
  { id: 'market', name: 'Night Market', icon: '🏮', note: 'Winning here draws a card' },
  { id: 'lighthouse', name: 'Lighthouse', icon: '🗼', note: 'Crew here gain +1 Power' },
];

export const RIVALS = [
  { name: 'Captain Brine', title: 'the Dockside Bully', hull: 20, emoji: '🦀', deckBias: ['ember', 'thorn'], taunt: 'My dock. My rules. My cards.' },
  { name: 'Madame Vesper', title: 'the Night Market Oracle', hull: 24, emoji: '🦉', deckBias: ['star', 'tide'], taunt: 'I have seen your hand. Twice.' },
  { name: 'The Prism Warden', title: 'keeper of the last light', hull: 28, emoji: '🔮', deckBias: ['ember', 'tide', 'thorn', 'star'], taunt: 'Every colour bows to the prism.' },
];

export const RELICS = [
  { id: 'brass-lantern', name: 'Brass Lantern', icon: '🏮', text: '+1 Lantern every turn' },
  { id: 'tide-chart', name: 'Tide Chart', icon: '🗺', text: 'Draw an extra card each turn' },
  { id: 'iron-keel', name: 'Iron Keel', icon: '⚓', text: 'Your ship starts each duel +8 Hull' },
  { id: 'prism-lens', name: 'Prism Lens', icon: '🔍', text: 'Confluence grants +2 Power instead of +1' },
];
