// Prism Harbor entry: campaign flow, mouse + keyboard input, screenshot scenes.
import { draftOptions, endPlayerTurn, instantiate, makeRng, newCampaign, playCard, startDuel } from './engine.js';
import { renderBattle, renderDraft, renderEnd, renderTitle } from './render.js';
import { chime } from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const rng = makeRng(seed * 7919 + 13);
let campaign = newCampaign(seed);
let selectedUid = null;

function paint() {
  if (campaign.screen === 'title') app.innerHTML = renderTitle(campaign);
  else if (campaign.screen === 'battle') app.innerHTML = renderBattle(campaign, selectedUid);
  else if (campaign.screen === 'draft') app.innerHTML = renderDraft(campaign);
  else if (campaign.screen === 'won') app.innerHTML = renderEnd(campaign, true);
  else if (campaign.screen === 'lost') app.innerHTML = renderEnd(campaign, false);
  wire();
}

function beginDuel() {
  selectedUid = null;
  startDuel(campaign, rng);
  chime('draw');
  paint();
}

function afterDuelCheck() {
  const d = campaign.duel;
  if (!d.winner) return false;
  if (d.winner === 'foe') { campaign.screen = 'lost'; chime('lose'); paint(); return true; }
  campaign.wins++;
  if (campaign.stage >= 2) { campaign.screen = 'won'; chime('win'); }
  else { campaign.draftChoices = draftOptions(rng); campaign.screen = 'draft'; chime('win'); }
  paint();
  return true;
}

function tryPlay(laneIndex) {
  if (selectedUid == null) return;
  const result = playCard(campaign.duel, selectedUid, laneIndex, campaign.relics);
  if (result.ok) {
    chime(result.events.some((e) => e.includes('Confluence')) ? 'confluence' : 'play');
    selectedUid = null;
    if (!afterDuelCheck()) paint();
  } else {
    chime('hit');
    campaign.duel.events = [`Cannot play there: ${result.reason}`];
    paint();
  }
}

function takeDraft(index) {
  const choice = campaign.draftChoices[index];
  if (!choice) return;
  if (choice.type === 'relic') { if (!campaign.relics.includes(choice.id)) campaign.relics.push(choice.id); }
  else campaign.drafted.push(choice.id);
  campaign.stage++;
  chime('confluence');
  beginDuel();
}

function wire() {
  document.getElementById('start-btn')?.addEventListener('click', beginDuel);
  document.getElementById('again-btn')?.addEventListener('click', () => {
    campaign = newCampaign(seed + Math.floor(Math.random() * 1000));
    paint();
  });
  document.getElementById('end-btn')?.addEventListener('click', () => {
    selectedUid = null;
    endPlayerTurn(campaign, rng);
    chime('hit');
    if (!afterDuelCheck()) paint();
  });
  app.querySelectorAll('.hand .card').forEach((el) => {
    el.addEventListener('click', () => {
      const uid = Number(el.dataset.uid);
      selectedUid = selectedUid === uid ? null : uid;
      chime('click');
      paint();
    });
  });
  app.querySelectorAll('.lane').forEach((el) => {
    el.addEventListener('click', () => tryPlay(Number(el.dataset.lane)));
  });
  app.querySelectorAll('[data-draft]').forEach((el) => {
    el.addEventListener('click', () => takeDraft(Number(el.dataset.draft)));
  });
  app.querySelectorAll('[data-draft-wrap]').forEach((el) => {
    el.addEventListener('click', () => takeDraft(Number(el.dataset.draftWrap)));
  });
}

document.addEventListener('keydown', (e) => {
  if (campaign.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); beginDuel(); return; }
  if (campaign.screen !== 'battle') return;
  const hand = campaign.duel.player.hand;
  if (/^[1-9]$/.test(e.key) && hand[Number(e.key) - 1]) {
    selectedUid = hand[Number(e.key) - 1].uid;
    paint();
  } else if (['q', 'w', 'e'].includes(e.key.toLowerCase())) {
    tryPlay('qwe'.indexOf(e.key.toLowerCase()));
  } else if (e.key === ' ') {
    e.preventDefault();
    document.getElementById('end-btn')?.click();
  } else if (e.key === 'Escape') {
    selectedUid = null;
    paint();
  }
});

// Deterministic showcase scenes for screenshots: ?shot=title|battle|draft|win|loss
function stageShot(kind) {
  if (kind === 'title') { campaign.screen = 'title'; paint(); return; }
  startDuel(campaign, makeRng(4242));
  const d = campaign.duel;
  // Deal a readable mid-game table from the actual decks and rules.
  d.turn = 4;
  d.player.energy = 5; d.player.maxEnergy = 6;
  d.player.hull = 19; d.foe.hull = 14;
  const fresh = (id) => instantiate(id);
  d.lanes[0].player = [fresh('magma-turtle'), fresh('cinder-sprite')];
  d.lanes[0].foe = [fresh('briar-knight')];
  d.lanes[1].player = [fresh('comet-juggler'), fresh('astral-fox')];
  d.lanes[1].foe = [fresh('reef-singer'), fresh('glass-eel')];
  d.lanes[2].player = [fresh('harbor-warden')];
  d.lanes[2].foe = [fresh('ash-duelist'), fresh('moon-moth')];
  d.player.hand = [fresh('furnace-brute'), fresh('starfall'), fresh('sap-vampire'), fresh('still-water'), fresh('elder-oak')];
  d.events = ['Confluence! Matching suits empower the lane', 'Astral Fox strikes the rival ship for 4', 'You hold the Night Market: draw a card'];
  d.cardsPlayed = 9; d.confluences = 3;
  if (kind === 'battle') { campaign.screen = 'battle'; selectedUid = d.player.hand[0].uid; paint(); }
  else if (kind === 'draft') { campaign.draftChoices = draftOptions(makeRng(99)); campaign.screen = 'draft'; paint(); }
  else if (kind === 'win') { campaign.wins = 3; campaign.stage = 2; d.foe.hull = 0; d.winner = 'player'; campaign.screen = 'won'; paint(); }
  else if (kind === 'loss') { campaign.wins = 1; d.player.hull = 0; d.winner = 'foe'; campaign.screen = 'lost'; paint(); }
}

const shot = params.get('shot');
if (shot) stageShot(shot); else paint();
