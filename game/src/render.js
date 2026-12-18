// DOM rendering for Prism Harbor: title, battle table, draft, win and loss.
import { KEYWORDS, RELICS, RIVALS, SUITS, cardById } from './cards.js';
import { lanePower, scoreLine } from './engine.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function suitChip(suit) {
  const s = SUITS[suit];
  return `<span class="suit-chip" style="border-color:${s.colour};color:${s.colour}">${s.glyph} ${s.name} — ${s.blurb}</span>`;
}

export function cardHtml(card, opts = {}) {
  const s = SUITS[card.suit];
  const kw = (card.keywords || []).map((k) => KEYWORDS[k].split(' — ')[0]).join(' · ');
  const stats = card.kind === 'crew'
    ? `<span title="Power">⚔ ${card.power + (card.bonusPower || 0)}</span><span title="Hull">♥ ${card.hull + (card.bonusHull || 0) - (card.damage || 0)}</span>`
    : `<span>✨ Spell</span><span>${s.glyph}</span>`;
  const cls = ['card', opts.selected ? 'selected' : '', opts.unaffordable ? 'unaffordable' : ''].join(' ');
  return `<button class="${cls}" data-uid="${card.uid ?? ''}" data-card="${card.id}" style="border-color:${s.colour}" aria-label="${esc(card.name)}, cost ${card.cost}">
    <span class="cost">${card.cost}</span>
    <div class="nm">${esc(card.name)}</div>
    <div class="art" style="color:${s.deep}">${card.art}</div>
    <div class="suitline" style="color:${s.deep}">${s.glyph} ${s.name.toUpperCase()}${kw ? ' · ' + kw.toUpperCase() : ''}</div>
    <div class="txt">${esc(card.text)}</div>
    <div class="stats">${stats}</div>
  </button>`;
}

function miniHtml(view) {
  const { card, power, hullLeft, confluence, spectrum } = view;
  const s = SUITS[card.suit];
  const kw = (card.keywords || []).join(' · ');
  const glow = spectrum ? '✦ SPECTRUM +1' : confluence ? `${s.glyph} CONFLUENCE +1` : '';
  return `<div class="mini" style="border-color:${s.colour}" title="${esc(card.name)} — ${esc(card.text)}">
    <div class="nm">${s.glyph} ${esc(card.name)}</div>
    <div class="art" style="color:${s.deep}">${card.art}</div>
    <div class="kw">${kw}</div>
    <div class="glow">${glow}</div>
    <div class="stats"><span>⚔ ${power}</span><span>♥ ${hullLeft}</span></div>
  </div>`;
}

function crewRow(duel, laneIndex, side, relics) {
  const views = lanePower(duel, laneIndex, side, relics);
  const slots = views.map(miniHtml);
  while (slots.length < 3) slots.push('<div class="empty-slot">·</div>');
  return `<div class="crewrow">${slots.join('')}</div>`;
}

function hullBar(hull, max, mine) {
  const pct = Math.max(0, Math.min(100, (hull / max) * 100));
  return `<div class="hullbar"><div class="hullfill ${mine ? 'mine' : ''}" style="width:${pct}%"></div></div>`;
}

export function renderTitle(campaign) {
  const rivals = RIVALS.map((r, i) => `<div>${r.emoji} <b>${r.name}</b>, ${r.title} — Hull ${r.hull}${i < campaign.stage ? ' ✓ beaten' : ''}</div>`).join('');
  return `
  <h1><span class="prism">PRISM</span> HARBOR</h1>
  <div class="tagline">a tide-table card duel in three lanes and four colours</div>
  <div class="title-card">
    <div class="suits">${Object.keys(SUITS).map(suitChip).join('')}</div>
    <div class="rules">
      <div><b>⚔ Duel in lanes.</b> Play crew to the Dock, Night Market or Lighthouse. At end of turn every crew strikes across its lane — Guards first, then the rival ship. Sink their Hull to win.</div>
      <div><b>✦ Confluence &amp; Spectrum.</b> Two crew of one suit in a lane empower each other (+1 Power). Three different suits shine as a Spectrum. Lanterns 🏮 pay card costs and grow each turn.</div>
      <div><b>🦉 Read the intent.</b> Your rival telegraphs their plan every turn. Counter it, win the Night Market to draw, then draft a card or relic and face the next captain.</div>
    </div>
    <div class="scoreboard"><span>🏆 Campaign: beat <b>3 captains</b></span><span>🃏 24 original cards</span><span>⌨ <span class="kbd">1–9</span> pick card · <span class="kbd">Q W E</span> lane · <span class="kbd">Space</span> end turn</span></div>
    <div style="text-align:center;line-height:1.7">${rivals}</div>
    <button class="big" id="start-btn">⚓ Set Sail — Duel ${campaign.stage + 1} of 3</button>
  </div>`;
}

export function renderBattle(campaign, selectedUid) {
  const d = campaign.duel;
  const selected = d.player.hand.find((c) => c.uid === selectedUid);
  const lanes = d.lanes.map((lane, i) => `
    <section class="lane ${selected ? 'targetable' : ''}" data-lane="${i}">
      <h3>${lane.icon} ${lane.name}</h3><div class="note">${lane.note}</div>
      <div class="side-label">${d.rival.name.toUpperCase()}</div>
      ${crewRow(d, i, 'foe', [])}
      <div class="vs">— ⚔ vs ⚔ —</div>
      ${crewRow(d, i, 'player', campaign.relics)}
      <div class="side-label">YOUR CREW</div>
    </section>`).join('');
  const hand = d.player.hand.map((c) => cardHtml(c, {
    selected: c.uid === selectedUid,
    unaffordable: c.cost > d.player.energy,
  })).join('');
  const lanterns = Array.from({ length: d.player.maxEnergy }, (_, i) =>
    `<span class="${i < d.player.energy ? '' : 'off'}">🏮</span>`).join('');
  const relics = campaign.relics.map((id) => RELICS.find((r) => r.id === id)).filter(Boolean)
    .map((r) => `<span title="${esc(r.text)}">${r.icon} ${r.name}</span>`).join(' · ');
  return `
  <div class="topbar">
    <div class="captain"><span class="face">${d.rival.emoji}</span><div><b>${d.rival.name}</b>, ${d.rival.title}<br>${hullBar(d.foe.hull, d.foe.maxHull, false)} Hull <b>${d.foe.hull}/${d.foe.maxHull}</b> · 🂠 ${d.foe.hand.length} cards</div></div>
    <div class="intent">“${esc(d.rival.taunt)}”<br>🔭 ${esc(d.intent)}</div>
    <div class="captain"><div style="text-align:right"><b>Your Ship</b> · Turn ${d.turn}<br>${hullBar(d.player.hull, d.player.maxHull, true)} Hull <b>${d.player.hull}/${d.player.maxHull}</b> · Deck ${d.player.deck.length}</div><span class="face">⛵</span></div>
  </div>
  <div class="lanes">${lanes}</div>
  <div class="foehand">${selected ? `Choose a lane for <b>${esc(selected.name)}</b> (click a lane, or press Q / W / E)` : 'Pick a card from your hand, then a lane to play it into'}</div>
  <div class="hand">${hand || '<div style="font-size:20px">No cards — end your turn to draw.</div>'}</div>
  <div class="controls">
    <div class="lanterns">${lanterns} <b>${d.player.energy}</b></div>
    <div class="log">${(d.events.length ? d.events : [scoreLine(campaign)]).map((e) => `<div>• ${esc(e)}</div>`).join('')}</div>
    <button id="end-btn">End Turn ⚔</button>
  </div>
  ${relics ? `<div style="text-align:center;margin-top:8px">Relics: ${relics}</div>` : ''}`;
}

export function renderDraft(campaign) {
  const picks = campaign.draftChoices.map((choice, i) => {
    if (choice.type === 'relic') {
      const r = RELICS.find((x) => x.id === choice.id);
      return `<button class="relic-pick" data-draft="${i}"><div class="art">${r.icon}</div><b>${r.name}</b><br>${r.text}<br><br>Relic — lasts all campaign</button>`;
    }
    const card = cardById(choice.id);
    return `<div data-draft-wrap="${i}">${cardHtml({ ...card, uid: `draft-${i}` })}</div>`;
  }).join('');
  return `<div class="banner">
    <h1><span class="prism">VICTORY</span> AT SEA</h1>
    <div class="sub">${RIVALS[campaign.stage].name} strikes their colours. The harbor offers you one prize:</div>
    <div class="scoreboard"><span>${esc(scoreLine(campaign))}</span></div>
    <div class="draft">${picks}</div>
    <div>Choose one — it joins your deck for the next duel.</div>
  </div>`;
}

export function renderEnd(campaign, won) {
  const d = campaign.duel;
  const headline = won ? '🏆 PRISM CHAMPION' : '🌊 SHIPWRECKED';
  const sub = won
    ? 'All three captains bow to your colours. The lighthouse burns prism-bright tonight.'
    : `${d.rival.name} sends your ship to the harbor floor. The tide, however, always returns.`;
  return `<div class="banner">
    <h1><span class="prism">${headline}</span></h1>
    <div class="sub">${sub}</div>
    <div class="scoreboard">
      <span>Duels won <b>${campaign.wins}/3</b></span>
      <span>Final Hull <b>${d.player.hull}/${d.player.maxHull}</b> vs <b>${d.foe.hull}/${d.foe.maxHull}</b></span>
      <span>Cards played <b>${d.cardsPlayed}</b></span>
      <span>Confluences <b>${d.confluences}</b></span>
      <span>Turns <b>${d.turn}</b></span>
    </div>
    <div style="font-size:44px">${won ? '🎆 ⛵ 🏮 ✦ 🏮 ⛵ 🎆' : '🌊 🫧 ⛵ 🫧 🌊'}</div>
    <button class="big" id="again-btn">${won ? '⚓ Sail Again' : '⚓ Raise the Ship & Retry'}</button>
  </div>`;
}
