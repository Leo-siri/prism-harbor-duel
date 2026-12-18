// Prism Harbor rules engine: pure state transitions, no DOM, fully testable.
import { CARDS, LANES, RELICS, RIVALS, cardById } from './cards.js';

export function makeRng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function shuffled(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

let uidCounter = 1;
export function instantiate(cardId) {
  const base = cardById(cardId);
  return { ...base, keywords: [...(base.keywords || [])], uid: uidCounter++, damage: 0, bonusPower: 0, bonusHull: 0, wardUsed: false };
}

export function buildDeck(biasSuits, rng, extra = []) {
  const pool = CARDS.filter((c) => !biasSuits || biasSuits.includes(c.suit));
  const ids = [];
  while (ids.length < 22) ids.push(pool[Math.floor(rng() * pool.length)].id);
  return shuffled([...ids, ...extra], rng).map(instantiate);
}

export function newCampaign(seed = 7) {
  return {
    seed, rngState: seed, stage: 0, relics: [], drafted: [],
    wins: 0, screen: 'title', duel: null, draftChoices: [], log: [],
  };
}

export function startDuel(campaign, rng) {
  const rival = RIVALS[campaign.stage];
  const keel = campaign.relics.includes('iron-keel') ? 8 : 0;
  const duel = {
    rival, turn: 1, phase: 'player', winner: null,
    player: { hull: 24 + keel, maxHull: 24 + keel, energy: 3, maxEnergy: 3, hand: [], deck: buildDeck(null, rng, campaign.drafted), discard: [] },
    foe: { hull: rival.hull, maxHull: rival.hull, energy: 3, maxEnergy: 3, hand: [], deck: buildDeck(rival.deckBias, rng), discard: [] },
    lanes: LANES.map((lane) => ({ ...lane, player: [], foe: [] })),
    intent: '', events: [], confluences: 0, cardsPlayed: 0,
  };
  drawCards(duel, 'player', 5);
  drawCards(duel, 'foe', 5);
  duel.intent = planIntent(duel);
  campaign.duel = duel;
  campaign.screen = 'battle';
  return duel;
}

export function drawCards(duel, side, n) {
  const p = duel[side];
  for (let i = 0; i < n; i++) {
    if (!p.deck.length) { p.deck = shuffled(p.discard, makeRng(duel.turn * 31 + i + 5)); p.discard = []; }
    if (p.deck.length && p.hand.length < 9) p.hand.push(p.deck.pop());
  }
}

export function lanePower(duel, laneIndex, side, relics = []) {
  const crew = duel.lanes[laneIndex][side];
  const suits = {};
  crew.forEach((c) => { suits[c.suit] = (suits[c.suit] || 0) + 1; });
  const confluence = Object.values(suits).some((n) => n >= 2);
  const spectrum = Object.keys(suits).length >= 3;
  const lens = relics.includes('prism-lens') ? 2 : 1;
  return crew.map((c) => ({
    card: c,
    power: c.power + c.bonusPower + (laneIndex === 2 ? 1 : 0) + (confluence && suits[c.suit] >= 2 ? lens : 0) + (spectrum ? 1 : 0),
    hullLeft: c.hull + c.bonusHull + (laneIndex === 0 ? 1 : 0) - c.damage,
    confluence: confluence && suits[c.suit] >= 2,
    spectrum,
  }));
}

export function canPlay(duel, card, laneIndex) {
  if (duel.phase !== 'player' || duel.winner) return false;
  if (card.cost > duel.player.energy) return false;
  if (card.kind === 'crew' && duel.lanes[laneIndex].player.length >= 3) return false;
  return true;
}

export function playCard(duel, uid, laneIndex, relics = []) {
  const idx = duel.player.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return { ok: false, reason: 'not in hand' };
  const card = duel.player.hand[idx];
  if (!canPlay(duel, card, laneIndex)) return { ok: false, reason: 'cannot afford or lane full' };
  duel.player.hand.splice(idx, 1);
  duel.player.energy -= card.cost;
  duel.cardsPlayed++;
  const events = [];
  if (card.kind === 'crew') {
    duel.lanes[laneIndex].player.push(card);
    events.push(`${card.name} joins ${duel.lanes[laneIndex].name}`);
    if (card.keywords.includes('spark')) { damageShip(duel, 'foe', 2); events.push('Spark singes the rival ship for 2'); }
    if (card.keywords.includes('echo')) { drawCards(duel, 'player', 1); events.push('Echo draws a card'); }
    const view = lanePower(duel, laneIndex, 'player', relics);
    if (view.some((v) => v.confluence)) { duel.confluences++; events.push('Confluence! Matching suits empower the lane'); }
    if (view.some((v) => v.spectrum)) events.push('Spectrum! Three suits shine together (+1 Power)');
  } else {
    applySpell(duel, card, laneIndex, 'player', events);
    duel.player.discard.push(card);
  }
  checkWinner(duel);
  duel.events = events;
  return { ok: true, events };
}

export function applySpell(duel, card, laneIndex, side, events = []) {
  const other = side === 'player' ? 'foe' : 'player';
  const lane = duel.lanes[laneIndex];
  switch (card.effect) {
    case 'blast3':
      lane[other].forEach((c) => hurtCrew(c, 3));
      events.push(`${card.name} blasts ${lane.name} for 3`);
      break;
    case 'energy2': duel[side].energy += 2; events.push('+2 Lanterns'); break;
    case 'bounce': {
      const target = [...lane[other]].sort((a, b) => b.power - a.power)[0];
      if (target) { lane[other] = lane[other].filter((c) => c !== target); target.damage = 0; duel[other].hand.push(target); events.push(`${target.name} washed back to hand`); }
      break;
    }
    case 'draw2': drawCards(duel, side, 2); events.push('Drew 2 cards'); break;
    case 'buffLane': lane[side].forEach((c) => { c.bonusPower += 2; c.bonusHull += 2; }); events.push(`${lane.name} crew gain +2/+2`); break;
    case 'heal6': duel[side].hull = Math.min(duel[side].maxHull, duel[side].hull + 6); events.push('Ship restored 6 Hull'); break;
    case 'starfall':
      duel.lanes.forEach((l) => l[other].forEach((c) => hurtCrew(c, 2)));
      damageShip(duel, other, 4); events.push('Starfall rains on every lane');
      break;
    case 'wish': drawCards(duel, side, 1); duel[side].energy += 1; events.push('A wish: +1 card, +1 Lantern'); break;
    default: events.push(`${card.name} fizzles`);
  }
  sweepDead(duel);
  return events;
}

export function hurtCrew(card, amount) {
  if (card.keywords.includes('ward') && !card.wardUsed && amount > 0) { card.wardUsed = true; return 0; }
  card.damage += amount;
  return amount;
}

export function damageShip(duel, side, amount) {
  duel[side].hull = Math.max(0, duel[side].hull - amount);
}

export function sweepDead(duel) {
  const fallen = [];
  duel.lanes.forEach((lane, li) => {
    ['player', 'foe'].forEach((side) => {
      const view = lanePower(duel, li, side);
      lane[side] = lane[side].filter((c, i) => {
        const alive = view[i].hullLeft > 0;
        if (!alive) { fallen.push(c.name); duel[side].discard.push(c); }
        return alive;
      });
    });
  });
  return fallen;
}

export function resolveCombat(duel, relics = []) {
  const events = [];
  duel.lanes.forEach((lane, li) => {
    for (const side of ['player', 'foe']) {
      const other = side === 'player' ? 'foe' : 'player';
      const attackers = lanePower(duel, li, side, side === 'player' ? relics : []);
      attackers.forEach(({ card, power }) => {
        const strikes = card.keywords.includes('swift') ? 2 : 1;
        for (let s = 0; s < strikes; s++) {
          const defenders = lane[other].filter((c) => lanePower(duel, li, other).find((v) => v.card === c)?.hullLeft > 0);
          const guard = defenders.find((c) => c.keywords.includes('guard'));
          const target = guard || defenders[0];
          if (target) {
            const dealt = hurtCrew(target, power);
            events.push(`${card.name} hits ${target.name} for ${dealt}`);
            if (card.keywords.includes('drain') && dealt > 0) duel[side].hull = Math.min(duel[side].maxHull, duel[side].hull + dealt);
          } else {
            damageShip(duel, other, power);
            events.push(`${card.name} strikes the ${other === 'foe' ? 'rival' : 'your'} ship for ${power}`);
            if (card.keywords.includes('drain')) duel[side].hull = Math.min(duel[side].maxHull, duel[side].hull + power);
          }
        }
      });
    }
    // Night Market prize: whoever holds more power there draws.
    const p = lanePower(duel, li, 'player', relics).reduce((a, v) => a + v.power, 0);
    const f = lanePower(duel, li, 'foe').reduce((a, v) => a + v.power, 0);
    if (li === 1 && p > f) { drawCards(duel, 'player', 1); events.push('You hold the Night Market: draw a card'); }
  });
  const fallen = sweepDead(duel);
  if (fallen.length) events.push(`Fallen: ${fallen.join(', ')}`);
  checkWinner(duel);
  return events;
}

export function planIntent(duel) {
  const affordable = duel.foe.hand.filter((c) => c.cost <= duel.foe.maxEnergy + 1);
  if (!affordable.length) return `${duel.rival.name} is saving Lanterns…`;
  const best = [...affordable].sort((a, b) => b.power + b.hull - (a.power + a.hull))[0];
  const weakest = duel.lanes.map((l, i) => [lanePower(duel, i, 'player').reduce((a, v) => a + v.power, 0), i]).sort((a, b) => a[0] - b[0])[0][1];
  return `Intent: ${duel.rival.name} eyes ${duel.lanes[weakest].name} with a ${best.cost}-Lantern ${best.suit} card`;
}

export function foeTurn(duel, rng) {
  const events = [];
  duel.foe.maxEnergy = Math.min(8, 2 + duel.turn);
  duel.foe.energy = duel.foe.maxEnergy;
  drawCards(duel, 'foe', 1);
  let guard = 0;
  while (guard++ < 6) {
    const playable = duel.foe.hand.filter((c) => c.cost <= duel.foe.energy)
      .sort((a, b) => (b.power + b.hull + b.cost) - (a.power + a.hull + a.cost));
    if (!playable.length) break;
    const card = playable[0];
    const open = duel.lanes.map((l, i) => i).filter((i) => duel.lanes[i].foe.length < 3);
    if (card.kind === 'crew' && !open.length) break;
    const laneIndex = open.sort((a, b) =>
      lanePower(duel, a, 'player').reduce((x, v) => x + v.power, 0) -
      lanePower(duel, b, 'player').reduce((x, v) => x + v.power, 0))[0] ?? 0;
    duel.foe.hand = duel.foe.hand.filter((c) => c !== card);
    duel.foe.energy -= card.cost;
    if (card.kind === 'crew') {
      duel.lanes[laneIndex].foe.push(card);
      events.push(`${duel.rival.name} plays ${card.name} to ${duel.lanes[laneIndex].name}`);
      if (card.keywords.includes('spark')) damageShip(duel, 'player', 2);
      if (card.keywords.includes('echo')) drawCards(duel, 'foe', 1);
    } else {
      applySpell(duel, card, laneIndex, 'foe', events);
      duel.foe.discard.push(card);
    }
    if (rng() < 0.15) break;
  }
  checkWinner(duel);
  return events;
}

export function endPlayerTurn(campaign, rng) {
  const duel = campaign.duel;
  if (!duel || duel.winner) return [];
  const events = [...resolveCombat(duel, campaign.relics)];
  if (!duel.winner) events.push(...foeTurn(duel, rng));
  if (!duel.winner) events.push(...resolveCombat(duel, campaign.relics));
  duel.turn++;
  duel.player.maxEnergy = Math.min(8, 2 + duel.turn) + (campaign.relics.includes('brass-lantern') ? 1 : 0);
  duel.player.energy = duel.player.maxEnergy;
  drawCards(duel, 'player', campaign.relics.includes('tide-chart') ? 2 : 1);
  duel.intent = planIntent(duel);
  duel.events = events.slice(-6);
  checkWinner(duel);
  return events;
}

export function checkWinner(duel) {
  if (duel.foe.hull <= 0 && duel.player.hull > 0) duel.winner = 'player';
  else if (duel.player.hull <= 0) duel.winner = 'foe';
  return duel.winner;
}

export function draftOptions(rng) {
  const cards = shuffled(CARDS, rng).slice(0, 2).map((c) => ({ type: 'card', id: c.id }));
  const relic = RELICS[Math.floor(rng() * RELICS.length)];
  return shuffled([...cards, { type: 'relic', id: relic.id }], rng);
}

export function scoreLine(campaign) {
  const d = campaign.duel;
  if (!d) return '';
  return `Turn ${d.turn} · Your Hull ${d.player.hull}/${d.player.maxHull} · ${d.rival.name} ${d.foe.hull}/${d.foe.maxHull} · Cards played ${d.cardsPlayed} · Confluences ${d.confluences}`;
}
