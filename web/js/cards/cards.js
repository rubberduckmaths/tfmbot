// cards.js -- card metadata (engine ids + rules text) and card DOM rendering.
import { watchArt } from './card_art.js';
import { t, tj, tagName, cardText as cardTr } from '../i18n.js';
import { esc } from '../dom.js';
import { asset } from '../assets.js';
// Card texts by language (i18n.js loads web/i18n/cards/<lang>.json): the card
// objects keep their English name/description (the game logic and art read
// those); what is SHOWN comes from these helpers.
const TR = (card) => (card && cardTr()?.[card.name]) || null;
export const cardName = (card) => TR(card)?.name || card?.name || '?';
// (a translated card without "desc" has nothing but its requirement sentence, which the requirement line says)
export const cardDesc = (card) => { const x = TR(card); return x ? x.desc || '' : card?.description || ''; };
const arr = (card, k) => { const en = card?.[k] || [], x = TR(card)?.[k]; return Array.isArray(x) && x.length === en.length ? x : en; };
export const cardActions = (card) => arr(card, 'actions');
export const cardEffects = (card) => arr(card, 'effects');
export const cardOrTitles = (card) => arr(card, 'orTitles');
// ('venus' is appended: index 12 is what the engine's Venus tag is assumed to be -- no base index moves. A view whose players
// carry 12 tag counts -- every game today -- shows no Venus slot: the tag strips draw only the counts the engine sends)
export const TAGS = ['building', 'space', 'power', 'science', 'jovian', 'earth', 'plant', 'microbe', 'animal', 'city', 'event', 'wild', 'venus'];
// Turmoil's parties (the ids are the icon file names, assets/parties/<id>.png); the order is the engine's party index (assumed: tm-app's)
export const PARTIES = ['mars-first', 'scientists', 'unity', 'greens', 'reds', 'kelvinists'];
export const RES = ['megacredit', 'steel', 'titanium', 'plant', 'power', 'heat'];
export const RES_LABEL = ['M€', 'steel', 'titanium', 'plants', 'energy', 'heat'];
const RES_KEY = { megacredits: 'megacredit', steel: 'steel', titanium: 'titanium', plants: 'plant', energy: 'power', heat: 'heat' };
// (12 asteroid -- Rotator Impacts -- and 13 preservation -- Pristar -- are assumed ids: the engine has no such resources yet)
export const CARD_RES_ICON = { 6: 'animal', 7: 'wild', 8: 'microbe', 9: 'science', 10: 'floater', 11: 'camp', 12: 'asteroid', 13: 'preservation' };
export const TYPE_NAME = ['Corporation', 'Automated', 'Active', 'Event', 'Prelude'];
// the tags PRINTED on a card (display only): its own, plus the event tag on an event (type 3)
const TAG_EVENT = TAGS.indexOf('event');
export const cardTags = (card) => { const g = card?.tags || []; return card?.type === 3 && !g.includes(TAG_EVENT) ? [...g, TAG_EVENT] : g; };

export class CardDB {
  constructor(engineCards, text) {
    this.cards = engineCards.map((c, id) => ({ id, ...c, ...(text[c.name] || {}) }));
    this.byName = new Map(this.cards.map((c) => [c.name, c]));
  }
  get(id) { return this.cards[id]; }
  name(id) { return this.cards[id]?.name ?? '?'; }        // English: the game logic compares these
  lname(id) { return cardName(this.cards[id]); }          // shown to the player
  // English and localized names -> card (the log's card chips; English names stay searchable)
  byAnyName(n) { return this.byName.get(n) || this.cards.find((c) => cardName(c) === n); }
}

// The requirement, said once, in brackets at the end of the card's text
// ("(Requires 1 plant, 1 microbe, 1 animal tag)"), built per language from
// req.* strings; the printed text's own leading requirement sentence is
// dropped so it isn't said twice (translated texts come without it).
const REQ_LEAD = /^\s*(Requires|It must be|Oxygen must be|Temperature must be|Venus must be)\b[^.]*\.\s*/;
const temp = (x) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x)} °C`;
function reqPart(r) {
  if ('temperature' in r) return t(r.max ? 'req.tempMax' : 'req.tempMin', { t: temp(r.temperature) });
  if ('oxygen' in r) return t(r.max ? 'req.oxyMax' : 'req.oxyMin', { n: r.oxygen });
  if ('oceans' in r) return t(r.max ? 'req.oceansMax' : 'req.oceansMin', { n: r.oceans });
  if ('production' in r) return t('req.prod', { res: t('req.res.' + r.production) });
  if ('greeneries' in r) return t('req.greeneries', { n: r.count });
  if ('cities' in r) return t(r.all ? 'req.citiesAll' : 'req.citiesOwn', { n: r.count });
  if ('colonies' in r) return t(r.max ? 'req.coloniesMax' : 'req.colonies', { n: r.colonies });
  if ('floaters' in r) return t('req.floaters', { n: r.floaters });
  if ('tag' in r) return t('req.tags', { list: t('req.tagItem', { n: r.count || 1, tag: t('tag.' + r.tag) }), n: r.count || 1 });
  // Venus Next / Turmoil
  if ('venus' in r) return t(r.max ? 'req.venusMax' : 'req.venusMin', { n: r.venus });
  if ('floaters' in r) return t('req.floaters', { n: r.floaters });
  if ('tr' in r) return t('req.tr', { n: r.tr });
  if ('party' in r) return t('req.party', { party: t('party.' + r.party) });
  if ('chairman' in r) return t(r.chairman === 'neutral' ? 'req.chairmanNeutral' : 'req.chairman');
  if ('partyLeader' in r) return t('req.partyLeader', { n: r.partyLeader });
  return '';
}
function reqLine(reqs) {
  const tags = reqs.filter((r) => 'tag' in r), parts = reqs.filter((r) => !('tag' in r)).map(reqPart).filter(Boolean);
  if (tags.length) {
    const one = tags.every((r) => (r.count || 1) === 1);
    parts.unshift(t('req.tags', { list: tj(tags.map((r) => t('req.tagItem', { n: r.count || 1, tag: t('tag.' + r.tag) }))), n: one ? 1 : 2 }));
  }
  return parts.length ? t('req.wrap', { list: tj(parts) }) : '';
}
function cardText(card) {
  const tr = TR(card);
  let d = tr ? tr.desc || '' : card.description || '';
  if (!(card.req || []).length) return d;
  if (!tr) {
    const lose = d.match(/^\s*Requires [^.]*? and that you lose (\d+) plants?\.\s*/);     // Kelp Farming-style: keep the cost
    // (Stratospheric Birds: "Requires Venus 12% and that you spend 1 floater from any card." -- the cost stays, as a sentence)
    const pay = !lose && d.match(/^\s*Requires [^.]*? and that you (spend [^.]*\.)\s*/);
    d = lose ? t('req.lose', { n: +lose[1] }) + ' ' + d.slice(lose[0].length)
      : pay ? pay[1][0].toUpperCase() + pay[1].slice(1) + ' ' + d.slice(pay[0].length) : d.replace(REQ_LEAD, '');
  }
  return `${d.trim()} ${reqLine(card.req)}`.trim();
}

const RES_ICON = { megacredits: 'megacredit', megacredit: 'megacredit', steel: 'steel', titanium: 'titanium', plants: 'plant', plant: 'plant', energy: 'power', heat: 'heat' };
function reqChip(r) {
  const mx = r.max ? `<i>${esc(t('card.max'))}</i>` : '';
  const img = (src, alt, cls) => `<img${cls ? ` class="${cls}"` : ''} src="${src}" alt="${alt}">`;
  if ('tag' in r) {
    const n = r.count || 1, ic = img(asset(`tags/${r.tag}.png`), r.tag);
    return n <= 3 ? ic.repeat(n) : `${n}${ic}`;
  }
  if ('temperature' in r) return `${mx}${img(asset('temperature.png'), 'temperature', 'thermo')}${r.temperature}°`;
  if ('oxygen' in r) return `${mx}${img(asset('oxygen.png'), 'oxygen')}${r.oxygen}%`;
  if ('oceans' in r) return `${mx}${img(asset('tiles/ocean.png'), 'oceans')}${r.oceans}`;
  if ('greeneries' in r) return `${mx}${img(asset('tiles/greenery.png'), 'greeneries')}${r.count}`;
  if ('cities' in r) return `${mx}${img(asset('tiles/city.png'), 'cities')}${r.count}${r.all ? `<i>${esc(t('card.all'))}</i>` : ''}`;
  if ('colonies' in r) return `${mx}${img(asset('res/colony.png'), 'colonies')}${r.colonies}`;
  if ('floaters' in r) return `${img(asset('res/floater.png'), 'floaters')}${r.floaters}`;
  if ('production' in r) return `<span class="rprod">${img(asset('res/' + (RES_ICON[r.production] || r.production) + '.png'), r.production)}</span>`;
  // Venus Next / Turmoil ('asp': an icon that is not square keeps its shape)
  if ('venus' in r) return `${mx}${img(asset('venus.png'), 'Venus', 'asp')}${r.venus}%`;
  if ('floaters' in r) return `${img(asset('res/floater.png'), 'floaters')}${r.floaters}`;
  if ('tr' in r) return `${img(asset('res/tr.png'), 'TR')}${r.tr}`;
  if ('party' in r) return img(asset(`parties/${r.party}.png`), r.party, 'asp');
  if ('chairman' in r) return `${r.chairman === 'neutral' ? `<i>${esc(t('card.neutral'))}</i>` : ''}${img(asset('res/chairman.png'), 'Chairman', 'asp')}`;
  if ('partyLeader' in r) return `${img(asset('res/delegate.png'), 'party leader', 'asp')}${r.partyLeader}`;
  return esc(reqPart(r));
}

// "decrease ANY player's production" (Herbivores, Heat Trappers...): the
// board game's red-bordered box, from the engine's own card rules (card.atk)
function atkBox(atk) {
  if (!atk || !atk.length) return '';
  const parts = atk.map(([r, n]) => `<span style="color:#ff8a8a">−${n}</span><img src="${asset(`res/${RES[r]}.png`)}" alt="">`);
  return `<div class="prodbox atk" title="${esc(t('card.atk'))}">${parts.join('')}</div>`;
}
// resources the card REMOVES from any player's stock (Giant Ice Asteroid: up to 6 plants; Sabotage: titanium /
// steel / M€ -- an either/or), from the engine rules (card.rmv): the board game's red "any player" frame
function rmvBox(rmv) {
  if (!rmv || !rmv.length) return '';
  const item = ([r, n]) => `<span class="pp"><span style="color:#ff8a8a">−${n}</span><img src="${asset(`res/${GAIN_ICON[r] || 'wild'}.png`)}" alt=""></span>`;   // (Virus: animals off a card; "pp": number and icon stay together when the box wraps)
  const plain = rmv.filter((x) => !x[2]).map(item);
  const alts = rmv.filter((x) => x[2]).map(item);
  const parts = [...plain, ...(alts.length ? [alts.join('<i>/</i>')] : [])];
  return `<div class="prodbox atk rmv" title="${esc(t('card.rmv'))}">${parts.join('')}</div>`;
}
// resources the card GIVES (not production), from the engine rules: resources
// added to cards and every alternative of an either/or -- a strip at the
// bottom of the card, "+3 plants / +3 microbes / +2 animals"
const GAIN_ICON = { 0: 'megacredit', 1: 'steel', 2: 'titanium', 3: 'plant', 4: 'power', 5: 'heat', 6: 'animal', 7: 'wild', 8: 'microbe', 9: 'science', 10: 'floater', 11: 'camp', 12: 'asteroid', 13: 'preservation' };
// CEO's Favorite Project adds a resource of ANY kind (microbe, animal, science, floater...) to a card that already
// has one; the engine rules name one resource type, so its gain shows a mixed cluster instead (a player's report:
// it read as microbes only)
const ANY_RES = ['microbe', 'animal', 'science', 'floater'];
// "to this card" is only true of a resource the card itself holds; the Colonies rows also mark their any-card adds
// with 1 (Airliners, Ecology Research, Urban Decomposers hold nothing), and three cards that do hold floaters add
// their on-play floaters to ANY card
const GAIN_ANY = new Set(['Atmo Collectors', 'Jovian Lanterns', 'Titan Floating Launch-pad']);
function gainRow(gain, name, res) {
  if (!gain || !gain.length) return '';
  gain = gain.map((g) => (g[3] === 1 && (g[0] !== res || GAIN_ANY.has(name)) ? [g[0], g[1], g[2], 2] : g));
  if (name === "CEO's Favorite Project") {
    const cl = ANY_RES.map((r) => `<img src="${asset(`res/${r}.png`)}" alt="">`).join('');
    return `<div class="gainrow" title="${esc(t('card.anyRes'))}"><span class="gi oncard">+${gain[0][1]}<span class="anyres">${cl}</span></span></div>`;
  }
  const item = ([r, n, , onCard]) => `<span class="gi${onCard ? ' oncard' : ''}" title="${esc(t(onCard === 2 ? 'card.toAny' : onCard === 1 ? 'card.toThis' : 'card.gain'))}">+${n}<img src="${asset(`res/${GAIN_ICON[r] || 'wild'}.png`)}" alt=""></span>`;
  const plain = gain.filter((g) => !g[2]).map(item);
  const opts = {};
  for (const g of gain) if (g[2]) (opts[g[2]] ||= []).push(g);
  const choice = Object.values(opts).map((grp) => grp.map(item).join('')).join('<i>/</i>');
  return `<div class="gainrow" title="${esc(t('card.gains'))}">${[...plain, choice].filter(Boolean).join('<i>·</i>')}</div>`;
}
// own production straight from the engine rules when the card text has none
function ipProd(ip) {
  if (!ip || !ip.length) return null;
  const K = ['megacredits', 'steel', 'titanium', 'plants', 'energy', 'heat'];
  return Object.fromEntries(ip.map(([r, n]) => [K[r], n]));
}

// a card's production box as {megacredits: 1, steel: -1, ...} (its text's, else the engine rules')
export const cardProd = (card) => card?.prod || ipProd(card?.ip) || null;

// an amount that is counted, not fixed ({tag: 'earth'}: per Earth tag; {tag, per: 2}: per 2 tags; {cities: {}}: per
// city; others / cities: every player's, the printed red frame): "1 <res> / [N] <what is counted>", as printed
// (colonies: per colony, {all: true} every player's; floaters: per floater you have; cards: {tags: 'none'}: per card
// of yours without a tag. A value that counts two things -- Molecular Printing: cities and colonies -- gives two.)
function perParts(v) {
  if (!v || typeof v !== 'object') return [];
  const n = v.per > 1 ? `<span>${v.per}</span>` : '', any = ` title="${esc(t('card.anyone'))}"`, out = [];
  // (Gyropolis: "for each Venus and Earth tag" -- a list of tags: one icon each)
  if (v.tag) out.push(`<i class="per">/</i>${n}${[].concat(v.tag).map((g) => `<img${v.others || v.all ? ` class="any"${any}` : ''} src="${asset(`tags/${g}.png`)}" alt="${esc(g)}">`).join('')}`);
  if (v.cities) out.push(`<i class="per">/</i>${n}<img class="hex any"${any} src="${asset('tiles/city.png')}" alt="city">`);
  if (v.colonies) out.push(`<i class="per">/</i>${n}<img${v.colonies.all ? ` class="any"${any}` : ''} src="${asset('res/colony.png')}" alt="colony">`);
  if (v.floaters) out.push(`<i class="per">/</i>${n}<img src="${asset('res/floater.png')}" alt="floater">`);
  if (v.cards && v.cards.tags === 'none') out.push(`<i class="per">/</i>${n}<b class="notag" title="${esc(t('card.noTag'))}"></b>`);
  return out;
}
const perCount = (v) => perParts(v)[0] || null;
function prodBox(prod) {
  if (!prod) return '';
  const neg = (v) => typeof v === 'number' && v < 0;
  // decreases first, as printed (Food Factory: -1 plant, then +4 M€), whatever order the data lists them in
  const rows = Object.entries(prod).filter(([k]) => RES_KEY[k]).sort((a, b) => neg(b[1]) - neg(a[1]));
  const parts = rows.map(([k, v]) => {
    const img = `<img src="${asset(`res/${RES_KEY[k]}.png`)}" alt="">`;
    if (typeof v !== 'object') return `<span class="pp"><span style="color:${v < 0 ? '#ff8a8a' : '#fff'}">${v > 0 ? '+' : ''}${v}</span>${img}</span>`;
    const per = perCount(v);
    // (Nitrogen-Rich Asteroid: 1 step, or 4 with 3 plant tags)
    if (per && v.then) return `<span class="pp"><span>+${v.count || 1}</span>${img}<i class="per">/</i><span>${v.min}</span><img src="${asset(`tags/${v.tag}.png`)}" alt="${esc(v.tag)}"><i class="per">:</i><span>+${v.then}</span>${img}</span>`;
    return `<span class="pp"><span>${per ? '+1' : '+X'}</span>${img}${per || ''}</span>`;
  });
  return parts.length ? `<div class="prodbox" title="${esc(t('card.prod'))}">${parts.join('')}</div>` : '';
}

// a production change the player sizes when playing it (Insulation: any number of heat production steps into M€
// production): the rules data has no box for it, so it is drawn here, X for the number as printed
const VAR_PROD = { Insulation: ['heat', 'megacredits'] };
function varProdBox(name) {
  const v = VAR_PROD[name];
  if (!v) return '';
  const img = (k) => `<img src="${asset(`res/${RES_KEY[k]}.png`)}" alt="">`;
  return `<div class="prodbox var" title="${esc(t('card.prod'))}"><span style="color:#ff8a8a">−X</span>${img(v[0])}<i>→</i><span>+X</span>${img(v[1])}</div>`;
}

// a production choice made when playing the card (Artificial Photosynthesis: +2 energy OR +1 plant production): the
// rules data has only the choice titles, so the box is drawn from here, "/" between the options
const OR_PROD = {
  'Artificial Photosynthesis': [['energy', 2], ['plants', 1]], 'Lunar Exports': [['plants', 2], ['megacredits', 5]],
  'Mining Area': [['steel', 1], ['titanium', 1]], 'Mining Rights': [['steel', 1], ['titanium', 1]],
};
function orProdBox(name) {
  const v = OR_PROD[name];
  if (!v) return '';
  const parts = v.map(([k, n]) => `<span>+${n}</span><img src="${asset(`res/${RES_KEY[k]}.png`)}" alt="">`);
  return `<div class="prodbox var" title="${esc(t('card.prod'))}">${parts.join('<i>/</i>')}</div>`;
}

// A blue card's action as the printed cards draw it, "cost → gain" (Steelworks' "spend 4 energy to gain 2
// steel and raise oxygen" was text only). Hand-written from the card texts (the rules data has no shape for actions):
// one string per action, options split by " | ", "cost > gain", items by spaces, "/" between alternatives. An item is
// [N]kind[.mod]: kind a res/ icon name or o2 temp ocean tr trade; p.<res> production (p.lowest: Robinson); per:<item>
// "for each"; mods .this (this card) .card (any card) .other (ANOTHER card) .any (any card, taken) .jov (a Jovian card) .ven (a Venus card) .look (look at
// it). Venus Next / Turmoil kinds: venus (the Venus track, one step), delegate, influence, asteroid, preservation. A trailing " *" keeps the text on the small card too (a condition the icons can't say).
const ACT_ICONS = {
  'AI Central': ['2card'],
  'Business Network': ['card.look *'],
  "Inventors' Guild": ['card.look *'],
  'Caretaker Contract': ['8heat > tr'],
  'Development Center': ['1power > card'],
  'Electro Catapult': ['1plant/1steel > 7megacredit'],
  'Industrial Center': ['7megacredit > p.steel'],
  'Physics Complex': ['6power > science.this'],
  'Power Infrastructure': ['Xpower > Xmegacredit'],
  'Restricted Area': ['2megacredit > card'],
  'Security Fleet': ['1titanium > wild.this'],
  'Space Elevator': ['1steel > 5megacredit'],
  Tardigrades: ['microbe.this'],
  Psychrophiles: ['microbe.this'],
  Ants: ['microbe.any > microbe.this'],
  'Aquifer Pumping': ['8megacredit > ocean *'],
  Birds: ['animal.this'],
  'Equatorial Magnetizer': ['-1p.power > tr'],
  'Extreme-Cold Fungus': ['1plant', '2microbe.other'],
  Fish: ['animal.this'],
  'GHG Producing Bacteria': ['microbe.this', '2microbe.this > temp'],
  Ironworks: ['4power > 1steel o2'],
  Livestock: ['animal.this'],
  'Martian Rails': ['1power > 1megacredit per:city.any *'],
  'Nitrite Reducing Bacteria': ['microbe.this', '3microbe.this > tr'],
  'Ore Processor': ['4power > 1titanium o2'],
  Predators: ['animal.any > animal.this'],
  'Regolith Eaters': ['microbe.this', '2microbe.this > o2'],
  'Search For Life': ['1megacredit > tag:microbe : science.this *'],
  'Small Animals': ['animal.this'],
  'Space Mirrors': ['7megacredit > p.power'],
  Steelworks: ['4power > 2steel o2'],
  'Symbiotic Fungus': ['microbe.other'],
  'Underground Detonations': ['10megacredit > 2p.heat'],
  'Water Import From Europa': ['12megacredit > ocean *'],
  'Water Splitting Plant': ['3power > o2'],
  'Robinson Industries': ['4megacredit > p.lowest *'],
  'United Nations Mars Initiative': ['3megacredit > tr *'],
  // Colonies
  // (the Colonies cards keep their text on the small card too: an icon row alone read as "2M€ -> ?")
  'Stormcraft Incorporated': ['floater.card *'],
  'Atmo Collectors': ['floater.this | floater.this > 2titanium/3power/4heat *'],
  'Floater Technology': ['floater.other *'],
  'Jovian Lanterns': ['1titanium > 2floater.this *'],
  'Jupiter Floating Station': ['floater.jov | 1megacredit per:floater.this *'],
  'Martian Zoo': ['1megacredit per:animal.this *'],
  'Red Spot Observatory': ['floater.this | floater.this > card *'],
  'Refugee Camps': ['-1p.megacredit > camp.this *'],
  'Sub-zero Salt Fish': ['animal.this *'],
  'Titan Air-scrapping': ['1titanium > 2floater.this | 2floater.this > tr *'],
  'Titan Floating Launch-pad': ['floater.jov | floater.this > trade *'],
  'Titan Shuttles': ['2floater.jov | Xfloater.this > Xtitanium *'],
  // Venus Next (text kept, as the Colonies cards)
  'Aerial Mappers': ['floater.card | floater.this > card *'],
  'Deuterium Export': ['floater.this | floater.this > p.power *'],
  Dirigibles: ['floater.card *'],
  'Extractor Balloons': ['floater.this | 2floater.this > venus *'],
  Extremophiles: ['microbe.card *'],
  'Floating Habs': ['2megacredit > floater.card *'],
  'Forced Precipitation': ['2megacredit > floater.this | 2floater.this > venus *'],
  'Jet Stream Microscrappers': ['1titanium > 2floater.this | 2floater.this > venus *'],
  'Local Shading': ['floater.this | floater.this > p.megacredit *'],
  'Maxwell Base': ['wild.ven *'],
  'Rotator Impacts': ['6megacredit > asteroid.this | asteroid.this > venus *'],
  Stratopolis: ['2floater.ven *'],
  'Stratospheric Birds': ['animal.this *'],
  'Sulphur-Eating Bacteria': ['microbe.this | Xmicrobe.this > 3Xmegacredit *'],
  Thermophiles: ['microbe.ven | 2microbe.this > venus *'],
  'Venus Magnetizer': ['-1p.power > venus *'],
  'Venusian Insects': ['microbe.this *'],
  Celestic: ['floater.card *'],
  // Turmoil
  'Martian Media Center': ['3megacredit > delegate *'],
  'Septem Tribus': ['2megacredit per:delegate *'],
  'Utopia Invest': ['-1p.wild > 4wild *'],
};
// A blue card's / corporation's EFFECT as the printed cards draw it, "trigger : result": same
// grammar as ACT_ICONS, plus tag:<tag> (tag icon), anyone (the trigger counts every player's), wild, card, vp (a card with a VP icon), a bare ':'
// or '=', ' | ' between two results to choose from. One string per
// effect in cardEffects() order; ' ; ' two triggers side by side; ' *' keeps the text on the small card. A card with no entry
// (Protected Habitats, Adaptation Technology, Helion, Inventrix, Mining Guild, Polyphemos, Poseidon, Trade Envoys ...) keeps its text.
const EFX_ICONS = {
  'Advanced Alloys': ['titanium : +1megacredit *', 'steel : +1megacredit *'],
  'Anti-Gravity Technology': ['card : -2megacredit'],
  'Earth Catapult': ['card : -2megacredit'],
  'Earth Office': ['tag:earth : -3megacredit'],
  'Mars University': ['tag:science : card > card *'],
  'Mass Converter': ['tag:space : -2megacredit'],
  'Media Group': ['tag:event : 3megacredit'],
  'Quantum Extractor': ['tag:space : -2megacredit'],
  'Space Station': ['tag:space : -2megacredit'],
  Shuttles: ['tag:space : -2megacredit'],
  'Warp Drive': ['tag:space : -4megacredit *'],
  'Standard Technology': ['3megacredit *'],
  'Viral Enhancers': ['tag:plant/tag:microbe/tag:animal : 1plant/wild.card'],
  Psychrophiles: ['tag:plant : microbe.this = 2megacredit *'],
  'Arctic Algae': ['anyone ocean : 2plant'],
  Decomposers: ['tag:animal/tag:plant/tag:microbe : microbe.this'],
  'Ecological Zone': ['tag:animal/tag:plant : animal.this'],
  Herbivores: ['greenery : animal.this'],
  'Immigrant City': ['anyone city : 1p.megacredit *'],
  'Olympus Conference': ['tag:science : science.this | science.this > card *'],
  Aridor: ['tag:wild : 1p.megacredit *'],
  'Optimal Aerobraking': ['tag:space tag:event : 3megacredit 3heat'],
  Pets: ['anyone city : animal.this'],
  'Research Outpost': ['card : -1megacredit'],
  'Rover Construction': ['anyone city : 2megacredit'],
  'Saturn Systems': ['anyone tag:jovian : 1p.megacredit'],
  Teractor: ['tag:earth : -3megacredit'],
  'Cheung Shing MARS': ['tag:building : -2megacredit'],
  'Point Luna': ['tag:earth : card'],
  'Valley Trust': ['tag:science : -2megacredit'],
  Vitor: ['vp : 3megacredit *'],
  CrediCor: ['-20megacredit : 4megacredit *'],
  EcoLine: ['7plant > greenery *'],
  'Interplanetary Cinematics': ['tag:event : 2megacredit'],
  PhoboLog: ['titanium : +1megacredit *'],
  'Tharsis Republic': ['anyone city : 1p.megacredit ; city : 3megacredit *'],
  Thorgate: ['tag:power : -3megacredit'],
  Arklight: ['tag:animal/tag:plant : animal.this *'],
  'Stormcraft Incorporated': ['floater.this : 2heat *'],
  'Cryo-Sleep': ['trade : -1wild *'],
  'Rim Freighters': ['trade : -1wild *'],
  'Martian Zoo': ['tag:earth : animal.this *'],
  'Sky Docks': ['card : -1megacredit *'],
  'Spin-off Department': ['20megacredit : card *'],
  // Venus Next / Turmoil
  Aphrodite: ['anyone venus : 2megacredit *'],
  Dirigibles: ['tag:venus : floater.this > 3megacredit *'],
  'Venus Waystation': ['tag:venus : -2megacredit *'],
  'Venusian Animals': ['tag:science : animal.this *'],
  'Lakefront Resorts': ['anyone ocean : 1p.megacredit *'],
  'Event Analysts': ['1influence *'],
  'GMO Contract': ['tag:plant/tag:animal/tag:microbe : 2megacredit *'],
};
const RES_NAME = { megacredits: 'megacredits', megacredit: 'megacredits', steel: 'steel', titanium: 'titanium', plant: 'plants', power: 'energy', heat: 'heat' };
function actItem(tok) {
  if (tok.startsWith('tag:')) {
    const g = tok.slice(4);
    return `<span class="ai tg" title="${esc(tagName(g))}"><img src="${asset(`tags/${g}.png`)}" alt="${g}"></span>`;
  }
  if (tok === ':') return '<i class="arr col">:</i>';
  if (tok === '=') return '<i>=</i>';
  if (tok === 'vp') return `<span class="ai"><b class="vpi" title="${esc(t('card.vp'))}">VP</b></span>`;
  if (tok === 'anyone') return `<span class="ai anyone" title="${esc(t('card.anyone'))}">${esc(t('card.anyoneShort'))}</span>`;
  const per = tok.startsWith('per:');
  if (per) tok = tok.slice(4);
  const m = tok.match(/^([-+]?\d+|\d?X)?(p\.)?([a-z0-9]+)(?:\.([a-z]+))?$/);      // (3X: Sulphur-Eating Bacteria's triple)
  if (!m) return esc(tok);
  const [, n, prod, kind, mod] = m;
  let html;
  if (kind === 'o2') html = `<img src="${asset('oxygen.png')}" alt="oxygen">`;
  else if (kind === 'temp') html = `<img class="thermo" src="${asset('temperature.png')}" alt="temperature">`;
  else if (kind === 'ocean' || kind === 'city' || kind === 'greenery') html = `<img class="hex" src="${asset(`tiles/${kind}.png`)}" alt="${kind}">`;
  else if (kind === 'trade') html = '<b class="trade">⇄</b>';
  else if (kind === 'venus') html = `<img class="asp" src="${asset('venus.png')}" alt="Venus">`;
  else if (kind === 'delegate' || kind === 'influence') html = `<img class="asp" src="${asset(`res/${kind}.png`)}" alt="${kind}">`;
  else html = `<img src="${asset(`res/${prod ? RES_KEY[RES_NAME[kind]] || 'wild' : kind}.png`)}" alt="${kind}">`;
  if (mod === 'jov') html += `<img class="jov" src="${asset('tags/jovian.png')}" alt="jovian">`;
  if (mod === 'ven') html += `<img class="jov" src="${asset('tags/venus.png')}" alt="venus">`;      // (the same corner badge)
  if (mod === 'look') html += '<b class="look">?</b>';
  const num = n != null ? `<span${n.startsWith('-') ? ' style="color:#ff8a8a"' : ''}>${n}</span>` : '';
  const cls = ['ai', prod && 'prod', mod && `m${mod === 'ven' ? 'jov' : mod}`].filter(Boolean).join(' ');
  const tip = [kind === 'wild' ? t('card.wildRes') : kind === 'camp' ? t('card.campRes') : '',
    kind === 'venus' ? t('card.venusStep') : kind === 'delegate' ? t('card.delegate') : kind === 'influence' ? t('card.influence') : '',
    mod === 'this' ? t('card.toThis') : mod === 'ven' ? t('card.toVenus') : mod === 'other' || mod === 'card' || mod === 'jov' ? t('card.toAny') : ''].filter(Boolean).join(' · ');
  return `${per ? '<i>/</i>' : ''}<span class="${cls}"${tip ? ` title="${esc(tip)}"` : ''}>${num}${html}</span>`;
}
// The cards whose rules print two actions (Atmo Collectors: four) as ONE sentence, "A, or B": each action as its icons, in the ENGINE's order
// (tfm_card_actions: often the sentence's order turned round), for the question "which action?" -- its buttons had no text of their own there, "Action 2"
// was blank (a player's report 12-28). Icons need no translation. Same grammar as ACT_ICONS; a resource only added has its +
const ACT_OPTS = {
  'Atmo Collectors': ['floater.this > 2titanium', 'floater.this > 3power', 'floater.this > 4heat', '+1floater.this'],
  'Jupiter Floating Station': ['+1floater.jov', '1megacredit per:floater.this'],
  'Red Spot Observatory': ['+1floater.this', 'floater.this > card'],
  'Titan Air-scrapping': ['1titanium > 2floater.this', '2floater.this > tr'],
  'Titan Floating Launch-pad': ['+1floater.jov', 'floater.this > trade'],
  'Titan Shuttles': ['+2floater.jov', 'Xfloater.this > Xtitanium'],
  'Aerial Mappers': ['floater.this > card', '+1floater.card'],
  'Deuterium Export': ['floater.this > p.power', '+1floater.this'],
  'Extractor Balloons': ['2floater.this > venus', '+1floater.this'],
  'Forced Precipitation': ['2floater.this > venus', '2megacredit > floater.this'],
  'Jet Stream Microscrappers': ['2floater.this > venus', '1titanium > 2floater.this'],
  'Local Shading': ['floater.this > p.megacredit', '+1floater.this'],
  'Rotator Impacts': ['asteroid.this > venus', '6megacredit > asteroid.this'],
  'Sulphur-Eating Bacteria': ['+1microbe.this', 'Xmicrobe.this > 3Xmegacredit'],
  Thermophiles: ['2microbe.this > venus', '+1microbe.ven'],
};
export const actionOptIcons = (card, i) => { const s = ACT_OPTS[card?.name]?.[i]; return s ? actIcons(s).html : ''; };
const actSide = (s) => s.trim().split(/\s+/).map((tok) => tok.split('/').map((a) => actItem(a)).join('<i>/</i>')).join('');
function actIcons(spec) {
  const keep = spec.endsWith(' *');
  const opts = spec.replace(/ \*$/, '').split(' | ').map((o) => {
    const [cost, gain] = o.includes(' > ') ? o.split(' > ') : [null, o];
    return `<span class="aopt">${cost ? `${actSide(cost)}<i class="arr">→</i>` : ''}${actSide(gain)}</span>`;
  });
  return { html: `<span class="aicons">${opts.join('<i class="or"></i>')}</span>`, keep };
}
// an effect: "trigger : result" groups (' ; ' apart), ':' between the two halves
function efxIcons(spec) {
  const keep = spec.endsWith(' *');
  const groups = spec.replace(/ \*$/, '').split(' ; ').map((g) => {
    const [trig, res] = g.includes(' : ') ? g.split(' : ') : [null, g];
    const opts = res.split(' | ').map((o) => {
      const [cost, gain] = o.includes(' > ') ? o.split(' > ') : [null, o];
      return `${cost ? `${actSide(cost)}<i class="arr">→</i>` : ''}${actSide(gain)}`;
    });
    return `<span class="aopt">${trig ? `${actSide(trig)}<i class="arr col">:</i>` : ''}${opts.join('<i class="or"></i>')}</span>`;
  });
  return { html: `<span class="aicons">${groups.join('<i class="gap"></i>')}</span>`, keep };
}
function effectFx(card, e, k) {
  const spec = EFX_ICONS[card.name]?.[k];
  const ic = spec ? efxIcons(spec) : null;
  return `<div class="fx${ic ? ` act hasic${ic.keep ? ' keep' : ''} eff` : ''}"><b>${esc(t('card.effect'))}</b>${ic ? ic.html : ''} <span class="atx">${esc(e)}</span></div>`;
}
function actionFx(card, a, k) {
  const spec = ACT_ICONS[card.name]?.[k];
  const ic = spec ? actIcons(spec) : null;
  return `<div class="fx act${ic ? ` hasic${ic.keep ? ' keep' : ''}` : ''}"><b>${esc(t('card.action'))}</b>${ic ? ic.html : ''} <span class="atx">${esc(a)}</span></div>`;
}

// a corporation's starting M€, the way the printed cards show it: a chip at the head of its start row, beside its
// production (a player) -- not a corner coin, which read as a cost
const startChip = (card) => (card.type === 0 && card.mc0 != null
  ? `<span class="fxi mc0" title="${esc(t('card.startMc'))}">${card.mc0}<img src="${asset('res/megacredit.png')}" alt="M€"></span>` : '');

// What the Colonies cards do at once that the engine's card fields do not carry (the text says it too): a colony placed, a
// trade fleet gained, TR / M€ / heat / cards, a tile. 'name:n'
const COL_CHIPS = {
  'Heavy Taxation': ['mc:4'], 'Ice Moon Colony': ['colony', 'ocean:1'], 'Impactor Swarm': ['heat:12'], 'Interplanetary Colony Ship': ['colony'],
  'Jovian Lanterns': ['tr:1'], 'Mining Colony': ['colony'], 'Minority Refuge': ['colony'], 'Nitrogen from Titan': ['tr:2'],
  'Pioneer Settlement': ['colony'], 'Red Spot Observatory': ['draw:2'], 'Research Colony': ['colony', 'draw:2'], 'Sky Docks': ['fleet'],
  'Space Port': ['city:1', 'fleet'], 'Space Port Colony': ['colony', 'fleet'], 'Trading Colony': ['colony'], Poseidon: ['colony'],
};
// What a card does to the NEXT card played (Indentured Workers: it costs 8 M€ less), in the effects' grammar
const NEXT_ICONS = { 'Indentured Workers': 'card : -8megacredit', Conscription: 'card : -16megacredit' };
// "Steal from any player" (Hired Raiders: 2 steel or 3 M€; Air Raid: 5 M€): the red any-player frame with the word in it.
// The rules data and the engine's card fields have no shape for it.
const STEAL = { 'Hired Raiders': [['steel', 2], ['megacredit', 3]], 'Air Raid': [['megacredit', 5]] };
// a resource the card takes off one of your own cards as it is played (Air Raid: 1 floater)
const LOSE_RES = { 'Air Raid': [['floater', 1]] };
// a production box that stands for another card's (Robotic Workforce: copy a building card's production box)
const COPY_PROD = { 'Robotic Workforce': 'building' };
function stealBox(name) {
  const v = STEAL[name];
  if (!v) return '';
  const parts = v.map(([r, n]) => `<span class="pp"><span>${n}</span><img src="${asset(`res/${r}.png`)}" alt=""></span>`);
  return `<div class="prodbox atk rmv steal" title="${esc(t('card.steal'))}"><b>${esc(t('card.stealShort'))}</b>${parts.join('<i>/</i>')}</div>`;
}
const copyProdBox = (name) => (COPY_PROD[name]
  ? `<div class="prodbox" title="${esc(t('card.prod'))}"><img src="${asset(`tags/${COPY_PROD[name]}.png`)}" alt="${COPY_PROD[name]}"></div>` : '');
// Icon row for immediate effects, the way the physical cards print them.
const n1 = (v) => (typeof v === 'object' || v == null ? 'X' : v);
// cards drawn: a number, or {count, keep, tag} (Business Contacts looks at 4 and keeps 2: 2 cards; Acquired Space
// Agency draws 2 cards with a space tag: the tag beside the card)
const drawN = (d) => (d && typeof d === 'object' ? d.keep ?? d.count ?? 1 : d);
function effectRow(card) {
  const out = [];
  const chip = (html, cls = '', tip = '') => out.push(`<span class="fxi ${cls}"${tip ? ` title="${esc(tip)}"` : ''}>${html}</span>`);
  for (const [r, n] of LOSE_RES[card.name] || []) chip(`<span style="color:#ff8a8a">−${n}</span><img src="${asset(`res/${r}.png`)}" alt="${r}">`);
  if (NEXT_ICONS[card.name]) chip(efxIcons(NEXT_ICONS[card.name]).html, 'nxt');
  // (Terraforming Ganymede: 1 TR per Jovian tag)
  // (Pristar -2, TerraLabs -1: a negative TR)
  if (card.tr) chip(`${typeof card.tr === 'number' && card.tr < 0 ? '−' + -card.tr : '+' + (perCount(card.tr) ? 1 : n1(card.tr))}<img src="${asset('res/tr.png')}" alt="TR">${perCount(card.tr) || ''}`, 'tr');
  for (const [k, v] of Object.entries(card.stock || {})) {
    if (!RES_KEY[k]) continue;
    const img = `<img src="${asset(`res/${RES_KEY[k]}.png`)}" alt="">`, pers = perParts(v);
    if (pers.length) for (const per of pers) chip(`+1${img}${per}`);
    else chip(`${typeof v === 'number' && v < 0 ? '' : '+'}${n1(v)}${img}`);
  }
  const g = card.global || {};
  if (g.temperature) chip(`${g.temperature > 1 ? g.temperature + '×' : ''}<img src="${asset('temperature.png')}" alt="temperature">`, 'glob');
  if (g.oxygen) chip(`${g.oxygen > 1 ? g.oxygen + '×' : ''}<img src="${asset('oxygen.png')}" alt="oxygen">`, 'glob');
  if (g.venus) chip(`${g.venus > 1 ? g.venus + '×' : ''}<img class="asp" src="${asset('venus.png')}" alt="Venus">`, 'glob', t('card.venusStep'));
  if (card.ocean) { const c = card.ocean.count || 1; chip(`${c > 1 ? c + '×' : ''}<img class="hex" src="${asset('tiles/ocean.png')}" alt="ocean">`); }
  if (card.greenery) chip(`<img class="hex" src="${asset('tiles/greenery.png')}" alt="greenery">`);
  // (cityAst: the city goes on a space the card names -- Noctis City, Ganymede Colony: the printed asterisk)
  if (card.city) chip(`<img class="hex" src="${asset('tiles/city.png')}" alt="city">${card.cityAst ? '<b class="ast">*</b>' : ''}`);
  // the card's own tile (Commercial District, Nuclear Zone...; Capital: a city tile of its own)
  if (card.tile) chip(card.tile === 'capital' ? `<img class="hex" src="${asset('tiles/city.png')}" alt="city"><b class="ast">*</b>` : `<span class="sptile"><img class="hex" src="${asset('tiles/special.png')}" alt=""><img class="spi" src="${asset(`tiles/${card.tile}.png`)}" alt="${esc(card.tile)}"></span>`, 'tip', t('what.cardTile', { card: cardName(card) }));
  // (Solar Probe: 1 card per 3 science tags)
  if (card.draw && card.draw.per) chip(`<img src="${asset('res/card.png')}" alt="card">${perCount(card.draw) || ''}`);
  else if (card.draw) chip(`${drawN(card.draw) !== 1 ? drawN(card.draw) + '×' : ''}<img src="${asset('res/card.png')}" alt="card">${card.draw.tag ? `<img src="${asset(`tags/${card.draw.tag}.png`)}" alt="${esc(card.draw.tag)}" title="${esc(tagName(card.draw.tag))}">` : ''}`);
  for (const c of COL_CHIPS[card.name] || []) {
    const [k, n] = c.split(':');
    if (k === 'colony') chip(`<img src="${asset('res/colony.png')}" alt="colony">`, 'tip', t('card.chipColony'));
    else if (k === 'fleet') chip('+1<b class="trade">⇄</b>', 'tip', t('card.chipFleet'));
    else if (k === 'tr' && !card.tr) chip(`+${n}<img src="${asset('res/tr.png')}" alt="TR">`, 'tr');
    else if (k === 'mc') chip(`+${n}<img src="${asset('res/megacredit.png')}" alt="M€">`);
    else if (k === 'heat') chip(`+${n}<img src="${asset('res/heat.png')}" alt="heat">`);
    else if (k === 'draw' && !card.draw) chip(`${n}×<img src="${asset('res/card.png')}" alt="card">`);
    else if (k === 'ocean' && !card.ocean) chip(`<img class="hex" src="${asset('tiles/ocean.png')}" alt="ocean">`);
    else if (k === 'city' && !card.city) chip(`<img class="hex" src="${asset('tiles/city.png')}" alt="city">`);
  }
  return out.length ? `<div class="fxrow">${out.join('')}</div>` : '';
}

// opts: { big, resCount, used, discount, onClick }
// Text that would run past the card's bottom (Search For Life, Immigrant City on the small face) or under
// its VP badge shrinks just enough to fit -- only on the cards that need it, down to 60% (the phone hand). It needs layout to
// measure, so it runs once the card is on the page (a card shown later, e.g. in a hidden panel, is measured
// when it is first seen: fitText can be called again).
const FIT_MIN = 0.6;
function fitWhenShown(el, tries = 4) {
  requestAnimationFrame(() => {
    if (el.isConnected && el.offsetHeight) fitText(el);
    else if (tries > 0) setTimeout(() => fitWhenShown(el, tries - 1), 250);
  });
}
// The top strip: requirements that don't fit beside the cost and the tags get a row of their own (Advanced Ecosystems;
// AI Central's 3 science icons on a hand card). Measured, not counted from the icons: the room differs from size to
// size (owner: Interstellar Colony Ship's "5 science" chip took a row of its own in the draft for no reason)
function fitTop(el) {
  const reqs = el.querySelector('.top .reqs');
  if (!reqs) return;
  el.classList.remove('crowd');
  if (reqs.scrollWidth > reqs.clientWidth + 1) el.classList.add('crowd');
}
// (the rectangles of a block's text lines; not of the elements in it)
function textRects(n) {
  const out = [], w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), rg = document.createRange();
  while (w.nextNode()) { rg.selectNodeContents(w.currentNode); for (const r of rg.getClientRects()) if (r.width > 0) out.push(r); }
  return out;
}
// A small card whose kept action / effect text cannot be made to fit even at the smallest size (Red Spot Observatory
// with its requirement on a row of its own, Atmo Collectors over its gain strip) lets its icons stand in for that
// text, as the other small cards do ('notx'); the large card always has the words.
export function fitText(el) {
  el.classList.remove('notx');
  for (const f of el.querySelectorAll('.fx.hasic')) f.style.paddingRight = '';
  let ok = fitOnce(el) !== false;
  if (!ok && !el.classList.contains('big') && el.querySelector('.fx.hasic .atx')) { el.classList.add('notx'); ok = fitOnce(el) !== false; }
  if (iconsClear(el)) fitOnce(el);
}
// an icon strip whose last icons sit under the VP medal (Red Spot Observatory's "→ card" in a dialog) ends short of it
function iconsClear(el) {
  const vp = el.querySelector('.vp'), body = el.querySelector('.body');
  const tf = getComputedStyle(el).transform;
  if (!vp || !vp.offsetHeight || !body || !body.offsetHeight || !(tf === 'none' || /^matrix\([^,]+, 0, 0,/.test(tf))) return false;
  const r = vp.getBoundingClientRect(), v = vp.classList.contains('var'), s = body.getBoundingClientRect().height / body.offsetHeight || 1;
  const top = r.top + (v ? 0 : r.height * 0.15), left = r.left + (v ? 0 : r.width * 0.2);
  let any = false;
  for (const f of el.querySelectorAll('.fx.hasic')) {
    const hit = [...f.querySelectorAll('.aicons .ai')].some((n) => { const q = n.getBoundingClientRect(); return q.width > 0 && q.right > left + s && q.bottom > top + s; });
    if (!hit) continue;
    f.style.paddingRight = `${Math.max(0, (f.getBoundingClientRect().right - left) / s + 1).toFixed(1)}px`;
    f.classList.add('wr');
    any = true;
  }
  return any;
}
// (false: the text still runs past the body, or under the medal / the gain strip, at the smallest size)
function fitOnce(el) {
  fitTop(el);
  const body = el.querySelector('.body');
  if (!body || !body.clientHeight) return true;
  body.style.fontSize = '';
  const unclear = () => { for (const f of body.querySelectorAll('.mclr')) f.remove(); };
  unclear();
  // an icon strip wider than its box (Viral Enhancers, Atmo Collectors in a dialog) breaks onto a second line
  for (const f of body.querySelectorAll('.fx.hasic')) { f.classList.remove('wr'); if (f.scrollWidth > f.clientWidth + 1) f.classList.add('wr'); }
  const vp = el.querySelector('.vp'), gr = el.querySelector('.gainrow');
  // the last line stays clear of the VP badge, and of the gain strip across the card's bottom (Imported Nitrogen,
  // Urban Decomposers: the strip sat on the last line of the text)
  const grRes = gr && gr.offsetHeight ? el.clientHeight - gr.offsetTop : 0;
  const reserve = Math.max(vp ? vp.offsetHeight * 0.8 : 0, grRes);
  // the text blocks' bottom (offsets: unaffected by the hand's scale transform); the art panel only fills spare room
  const kids = [...body.children].filter((k) => !k.classList.contains('art'));
  const low = (res) => Math.max(0, ...kids.map((k) => k.offsetTop + k.offsetHeight)) - body.offsetTop > body.clientHeight - res + 1;
  // Offsets are whole pixels: a box could still run 2 px past the body and lose its bottom border (Mining Guild,
  // Immigrant City in a dialog). Where the card is not rotated (everywhere but the hand's fan) the exact rectangles
  // say so; "scale" turns them back into the card's own pixels (dialogs and the tableau zoom the card).
  const tf = getComputedStyle(el).transform, flat = tf === 'none' || /^matrix\([^,]+, 0, 0,/.test(tf);
  const scale = () => body.getBoundingClientRect().height / body.offsetHeight || 1;
  const cut = () => { const on = flat ? kids.filter((n) => n.offsetHeight) : []; return on.length > 0 && (Math.max(...on.map((n) => n.getBoundingClientRect().bottom)) - body.getBoundingClientRect().bottom) / scale() > 0.75; };
  const over = () => low(reserve) || cut();
  const base = parseFloat(getComputedStyle(body).fontSize);
  let k = 1;
  const step = () => { k -= 0.05; if (k < FIT_MIN - 1e-6) return false; body.style.fontSize = `${(base * k).toFixed(2)}px`; return true; };
  if (over()) while (step() && over());
  // Text that still runs under the medal (the VP* plate stands taller than the reserve: Space Port Colony's "in play.";
  // Domed Crater, Open City at the smallest size): those lines end short of the medal instead, by two floats at the
  // head of the block -- one down to the medal's top, one of the medal's width beside it. Only blocks with a line
  // under the medal get them; if the longer text then runs past the body, one size smaller, and again.
  if (!vp || !flat || !vp.offsetHeight) return !over();
  const zone = () => {     // the plate itself; of the round medal, the coin inside its wreath
    const r = vp.getBoundingClientRect(), v = vp.classList.contains('var');
    return { top: r.top + (v ? 0 : r.height * 0.15), left: r.left + (v ? 0 : r.width * 0.2) };
  };
  const under = () => {
    const z = zone(), s = scale();
    return kids.map((n) => (n.matches('.fx.hasic') ? n.querySelector('.atx') : n))
      .filter((n) => n && !n.classList.contains('icons') && n.offsetHeight && textRects(n).some((r) => r.right > z.left + s && r.bottom > z.top + s));
  };
  const clear = () => {
    for (const n of under()) {
      const z = zone(), s = scale(), nr = n.getBoundingClientRect(), cs = getComputedStyle(n);
      const top = nr.top + (parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop)) * s;
      const right = nr.right - (parseFloat(cs.borderRightWidth) + parseFloat(cs.paddingRight)) * s;
      const a = document.createElement('span'), b = document.createElement('span');
      a.className = b.className = 'mclr';
      a.style.cssText = `float:right;width:0;height:${Math.max(0, (z.top - top) / s).toFixed(2)}px`;
      b.style.cssText = `float:right;clear:right;width:${Math.max(0, (right - z.left) / s + 1).toFixed(2)}px;height:999px`;
      n.prepend(a, b);
      const end = Math.max(0, ...textRects(n).map((r) => r.bottom));     // (the block ends with its text, not with the float)
      b.style.height = `${Math.max(0, (end - b.getBoundingClientRect().top) / scale()).toFixed(2)}px`;
    }
  };
  if (!under().length) return !low(grRes) && !cut();
  for (;;) {
    clear();
    if (!low(grRes) && !cut()) return true;
    unclear();
    if (!step()) return false;
    if (!under().length) return !low(grRes) && !cut();
  }
}

export function cardEl(card, opts = {}) {
  const el = document.createElement('div');
  // an event shows the event tag beside its own tags, as the printed cards do (the engine data has no event tag: it is
  // the card type -- so the players' tag counts, which leave played events out, are unchanged)
  const tagIds = cardTags(card);
  el.className = `card t${card.type}` + (opts.big ? ' big' : '') + (card.type === 0 ? ' corpc' : '');   // ('crowd': fitTop, once the card is on the page)
  el.dataset.id = card.id;
  const tags = tagIds.map((g) => `<img src="${asset(`tags/${TAGS[g]}.png`)}" alt="${TAGS[g]}" title="${esc(tagName(TAGS[g]))}">`).join('');
  // requirements as small red-bordered icon chips (one chip per requirement)
  const reqs = (card.req || []).length ? `<div class="reqs">${card.req.map((r) => `<span class="req${r.max ? ' max' : ''}" title="${esc(t('card.requires', { what: reqPart(r) }))}">${reqChip(r)}</span>`).join('')}</div>` : '';
  let cost = '';
  if (card.type === 1 || card.type === 2 || card.type === 3) {
    const c = opts.discount ? Math.max(0, card.cost - opts.discount) : card.cost;
    cost = `<div class="cost${opts.discount ? ' disc' : ''}" title="${esc(t('card.cost'))}">${c}</div>`;
  }
  // (two actions on one card are a choice -- one action a generation: the printed "or" between them)
  const fx = [
    cardActions(card).map((a, k) => actionFx(card, a, k)).join(`<div class="fxor">${esc(t('card.or'))}</div>`),
    ...cardEffects(card).map((a, k) => effectFx(card, a, k)),
  ].join('');
  let vp = '';
  if (card.hasvp && card.vp) vp = `<div class="vp" title="${esc(t('card.vp'))}">${card.vp}</div>`;
  // (vpNow: what a card in play scores now -- Fish, Commercial District... -- the engine's count; else the rule's VP*)
  else if (card.hasvp || card.vpText) vp = `<div class="vp var" title="${esc(arr(card, 'vpText').join(' '))}">${opts.vpNow != null ? opts.vpNow : 'VP*'}</div>`;
  const resn = opts.resCount != null ? `<div class="resn"><img src="${asset(`res/${CARD_RES_ICON[card.res] || 'wild'}.png`)}" alt="">${opts.resCount}</div>` : '';
  el.innerHTML = `
    <div class="top">${cost}${reqs}<div class="ctags">${tags}</div></div>
    <div class="title">${esc(cardName(card))}</div>
    <div class="body"><div class="icons">${startChip(card)}${prodBox(card.prod || ipProd(card.ip)) || varProdBox(card.name) || orProdBox(card.name) || copyProdBox(card.name)}${atkBox(card.atk)}${rmvBox(card.rmv)}${effectRow(card)}${stealBox(card.name)}</div>${cardText(card) ? `<div class="desc">${esc(cardText(card))}</div>` : ''}${fx}${card.vpText && !card.description?.includes(card.vpText[0]) ? `<div class="desc"><i>${esc(arr(card, 'vpText').join(' '))}</i></div>` : ''}<div class="art"><i></i></div></div>
    ${gainRow(card.gain, card.name, card.res)}${vp}${resn}${opts.used ? `<div class="used">${esc(t('card.used'))}</div>` : ''}`;
  el.title = cardName(card) === card.name ? card.name : `${cardName(card)} · ${card.name}`;   // the English name stays findable
  el.dataset.name = card.name;
  watchArt(el.querySelector('.art'), card);            // a painted vignette in the spare space, where cards are shown large (card_art.js)
  fitWhenShown(el);
  if (opts.onClick) el.addEventListener('click', (e) => { e.stopPropagation(); opts.onClick(card, el); });
  return el;
}
