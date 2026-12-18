import assert from 'node:assert/strict';
import test from 'node:test';
import { CARDS, SUITS } from '../game/src/cards.js';
import {
  applySpell, canPlay, draftOptions, endPlayerTurn, instantiate, lanePower,
  makeRng, newCampaign, playCard, resolveCombat, startDuel,
} from '../game/src/engine.js';

function freshDuel(seed = 11) {
  const campaign = newCampaign(seed);
  const rng = makeRng(seed * 101 + 3);
  startDuel(campaign, rng);
  return { campaign, rng, duel: campaign.duel };
}

test('catalogue: 24 cards, four suits, readable costs', () => {
  assert.equal(CARDS.length, 24);
  assert.deepEqual(Object.keys(SUITS).sort(), ['ember', 'star', 'thorn', 'tide']);
  for (const suit of Object.keys(SUITS)) assert.equal(CARDS.filter((c) => c.suit === suit).length, 6);
  for (const c of CARDS) { assert.ok(c.cost >= 0 && c.cost <= 6, c.id); assert.ok(c.text.length > 5); }
});

test('duel starts with hands, hull and a readable intent', () => {
  const { duel } = freshDuel();
  assert.equal(duel.player.hand.length, 5);
  assert.equal(duel.foe.hand.length, 5);
  assert.equal(duel.player.hull, 24);
  assert.match(duel.intent, /Intent:/);
  assert.equal(duel.lanes.length, 3);
});

test('playing a crew card spends lanterns and fills the lane', () => {
  const { duel } = freshDuel();
  duel.player.energy = 8;
  const card = instantiate('ash-duelist');
  duel.player.hand = [card];
  assert.ok(canPlay(duel, card, 0));
  const result = playCard(duel, card.uid, 0);
  assert.ok(result.ok);
  assert.equal(duel.player.energy, 6);
  assert.equal(duel.lanes[0].player[0].name, 'Ash Duelist');
});

test('confluence empowers matching suits, spectrum rewards variety', () => {
  const { duel } = freshDuel();
  duel.lanes[1].player = [instantiate('comet-juggler'), instantiate('astral-fox')];
  const view = lanePower(duel, 1, 'player');
  assert.ok(view.every((v) => v.confluence));
  assert.equal(view[0].power, 3); // 2 base + 1 confluence
  duel.lanes[1].player = [instantiate('comet-juggler'), instantiate('glass-eel'), instantiate('cinder-sprite')];
  const spectrum = lanePower(duel, 1, 'player');
  assert.ok(spectrum.every((v) => v.spectrum));
});

test('lane bonuses: dock hull, lighthouse power', () => {
  const { duel } = freshDuel();
  duel.lanes[0].player = [instantiate('cinder-sprite')];
  duel.lanes[2].player = [instantiate('cinder-sprite')];
  assert.equal(lanePower(duel, 0, 'player')[0].hullLeft, 2);
  assert.equal(lanePower(duel, 2, 'player')[0].power, 3);
});

test('combat respects guard and hits the ship when lane is open', () => {
  const { duel } = freshDuel();
  duel.lanes.forEach((l) => { l.player = []; l.foe = []; });
  duel.lanes[0].player = [instantiate('furnace-brute')];
  duel.lanes[0].foe = [instantiate('seedling'), instantiate('briar-knight')];
  const foeHull = duel.foe.hull;
  resolveCombat(duel);
  assert.equal(duel.foe.hull, foeHull); // guard soaked it
  duel.lanes[0].foe = [];
  duel.lanes[0].player = [instantiate('furnace-brute')];
  resolveCombat(duel);
  assert.ok(duel.foe.hull < foeHull);
});

test('ward shrugs off the first hit, drain heals', () => {
  const { duel } = freshDuel();
  duel.lanes.forEach((l) => { l.player = []; l.foe = []; });
  duel.player.hull = 10;
  duel.lanes[1].player = [instantiate('sap-vampire')];
  duel.lanes[1].foe = [instantiate('moon-moth')];
  resolveCombat(duel);
  assert.ok(duel.player.hull > 10 || duel.lanes[1].foe[0].damage === 0);
});

test('spells: blast, draw, heal, starfall', () => {
  const { duel } = freshDuel();
  duel.lanes[0].foe = [instantiate('cinder-sprite'), instantiate('glass-eel')];
  applySpell(duel, instantiate('flare-bombard'), 0, 'player');
  assert.equal(duel.lanes[0].foe.length, 0);
  const hand = duel.player.hand.length;
  applySpell(duel, instantiate('still-water'), 0, 'player');
  assert.equal(duel.player.hand.length, Math.min(9, hand + 2));
  duel.player.hull = 5;
  applySpell(duel, instantiate('mend-sails'), 0, 'player');
  assert.equal(duel.player.hull, 11);
  const foeHull = duel.foe.hull;
  applySpell(duel, instantiate('starfall'), 0, 'player');
  assert.equal(duel.foe.hull, foeHull - 4);
});

test('full turn cycle: foe plays, energy grows, game can end', () => {
  const { campaign, rng, duel } = freshDuel(23);
  for (let i = 0; i < 30 && !duel.winner; i++) {
    duel.player.hand.slice().forEach((c) => { if (canPlay(duel, c, i % 3)) playCard(duel, c.uid, i % 3, campaign.relics); });
    endPlayerTurn(campaign, rng);
  }
  assert.ok(duel.turn > 3);
  assert.ok(duel.player.maxEnergy >= 5);
});

test('draft offers two cards and a relic', () => {
  const options = draftOptions(makeRng(5));
  assert.equal(options.length, 3);
  assert.equal(options.filter((o) => o.type === 'relic').length, 1);
  assert.equal(options.filter((o) => o.type === 'card').length, 2);
});

test('unaffordable and full-lane plays are refused', () => {
  const { duel } = freshDuel();
  duel.player.energy = 0;
  const pricey = instantiate('nova-herald');
  duel.player.hand = [pricey];
  assert.equal(playCard(duel, pricey.uid, 0).ok, false);
  duel.player.energy = 9;
  duel.lanes[0].player = [instantiate('seedling'), instantiate('seedling'), instantiate('seedling')];
  assert.equal(playCard(duel, pricey.uid, 0).ok, false);
});
