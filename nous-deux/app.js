/* Nous deux — appli de couple (GitHub Pages + Supabase) */
(() => {
const $ = s => document.getElementById(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const when = t => { if (!t) return ''; const d = new Date(t); const k = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); const h = pad(d.getHours()) + ':' + pad(d.getMinutes()); return k === today() ? h : d.toLocaleDateString('fr-FR', {day: 'numeric', month: 'short'}) + ' · ' + h; };
const safeUrl = u => typeof u === 'string' && u.startsWith('https://') ? u : '';
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };

const HEARTS = ['❤️','🩷','🧡','💛','💚','💙','🩵','💜','🤎','🖤','🩶','🤍','❤️‍🔥','❤️‍🩹','💖','💗','💓','💞','💕','💘','💝','💟','❣️','♥️','💔','😍','🥰','😘','😻','💑','💏','🫶','💌','💋','🌹'];
const RAINMIX = ['❤️','💖','💕','💗','💘','💞','🩷'];
const HEART_RE = new RegExp([...HEARTS, '❤', '♥', '❣'].sort((a, b) => b.length - a.length).map(e => e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'u');
const heartIn = t => (String(t || '').match(HEART_RE) || [])[0];
const MOODS = ['😊','🥰','😍','😘','🤗','😌','😇','🥳','😎','🤪','😂','🫠','😴','🥱','🤒','🤕','😢','😭','🥺','😤','😡','😰','🤯','😶','🙃','🤤','🫶','💪','🔥','❄️','☀️','🌧️','🌈','💤','🍀','✨'].concat(HEARTS).filter((e, i, a) => a.indexOf(e) === i);
const SITS = [
 ['Les cœurs', HEARTS],
 ['Ensemble', ['💞','🥰','🫶','💑','💏','🏠','🛋️','🍿','🎬','🎮','🎲','🧩','🍝','🍕','🍣','🍔','☕','🍷','🛁','🌙']],
 ['Loin l’un de l’autre', ['✈️','🌍','🚆','🚗','🚌','📞','📱','💌','⏳','🗓️','🥺','🫂','💭','🌉']],
 ['Chacun de son côté', ['📚','✍️','💼','💻','🏢','🏋️','🏐','⚽','🏃','🚿','🛒','🧹','🍳','👨‍👩‍👧','🚗','💤']],
 ['On sort', ['🎉','🏖️','⛰️','🎡','🎤','🛍️','🌳','🏟️','🎨','🍦','🌃','🎂','🎆','🎳','⛸️','🚴']],
 ['La météo du couple', ['☀️','🌈','🔥','😂','😌','🕊️','🤝','💍','🌧️','⛈️','😤','🤒','🥶','🌸','🌟','🐢']]
];
const GESTURES = [['🤗','Un câlin'],['😘','Un bisou'],['❤️','Je t’aime'],['💭','Je pense à toi'],['📞','Appelle-moi'],['🥺','Tu me manques'],['☀️','Bonjour'],['🌙','Bonne nuit'],['🍕','J’ai faim'],['🎉','Bravo !'],['🫂','Courage'],['😂','Mdr']];
const LISTS = [['sorties','🎡 Sorties'],['films','🎬 Films'],['restos','🍜 Restos'],['voyages','✈️ Voyages'],['envies','✨ Envies'],['courses','🛒 Courses']];
const QS = ["Quel est ton souvenir préféré de nous deux ?","Qu'est-ce qui t'a fait sourire aujourd'hui ?","Où aimerais-tu qu'on parte ensemble ?","Quelle petite habitude de l'autre te fait craquer ?","Quel plat on devrait cuisiner ensemble ?","Quelle chanson te fait penser à nous ?","Qu'est-ce que tu aimerais qu'on fasse ce week-end ?","De quoi es-tu fier ou fière cette semaine ?","Quel film on devrait absolument regarder ensemble ?","Quelle est ta façon préférée de recevoir de l'affection ?","Qu'est-ce que tu as appris sur moi récemment ?","Quel serait notre rendez-vous parfait ?","Qu'est-ce qui te rend heureux ou heureuse en ce moment ?","Quel défi aimerais-tu qu'on relève à deux ?","Te souviens-tu de notre premier message ?","Quel surnom tu préfères qu'on te donne ?","Qu'est-ce qu'on devrait faire plus souvent ?","Quel est ton rêve pour dans cinq ans ?","Quel moment de la journée tu préfères passer avec moi ?","Si on avait un jour de libre sans limite, on ferait quoi ?","Quelle qualité de l'autre tu admires le plus ?","Quelle tradition aimerais-tu qu'on crée ?","Quel est ton snack préféré pour une soirée film ?","Qu'est-ce qui t'aide quand tu es stressé ou stressée ?","Quelle ville rêverais-tu de découvrir avec moi ?","Quel a été ton plus gros fou rire avec moi ?","Qu'est-ce que tu voudrais que je sache sur ta journée ?","Quelle chose simple te ferait plaisir demain ?","Quel est ton meilleur souvenir d'enfance ?","Quel sport ou activité on devrait essayer ensemble ?","Qu'est-ce qui t'a surpris chez moi au début ?","Quelle est la plus belle chose que je t'ai dite ?","Plutôt soirée cocooning ou sortie ?","Quel cadeau t'a le plus touché dans ta vie ?","Quel objectif personnel je peux t'aider à atteindre ?","Qu'est-ce que « se sentir chez soi » veut dire pour toi ?","Quelle est ta saison préférée et pourquoi ?","Quel talent caché aimerais-tu avoir ?","Quelle photo de nous tu préfères ?","Qu'est-ce qui te manque quand on n'est pas ensemble ?","Si on écrivait un livre sur nous, quel serait le titre ?","Quel est le meilleur conseil qu'on t'ait donné ?","Quel petit geste de ma part te fait du bien ?","Qu'est-ce que tu attends avec impatience ce mois-ci ?","Quelle est la chose la plus folle que tu voudrais faire une fois ?","Quel emoji nous représente le mieux ?","Quelle est ta chanson du moment ?","Où te vois-tu vivre plus tard ?","Quel est ton plat réconfort ?","Quel animal on adopterait ensemble ?"];

/* ---------- état ---------- */
const S = {locs: {}, nick: {}, info: {}, status: null, moods: {}, sleep: {}, reads: {}, notes: [], answers: [], items: [], photos: [], dates: []};
const docs = new Map();
let sb = null, couple = store.get('nd_couple'), uid = null, loaded = false, showCode = false;
let listTab = 'sorties', lbPhoto = null, page = 'accueil';
const meKey = () => 'nd_me_' + couple;
uid = couple ? store.get(meKey()) : null;
const realName = id => S.nick[id] || (id === uid ? 'Toi' : 'Ton cœur');
const nameOf = id => id === uid ? 'Toi' : realName(id);

function banner(t) { const b = $('banner'); b.textContent = t; b.hidden = !t; }
const pop = el => { el.animate?.([{transform: 'scale(.9)'}, {transform: 'scale(1)'}], {duration: 180}); };

function rebuild() {
  Object.assign(S, {locs: {}, nick: {}, info: {}, status: null, moods: {}, sleep: {}, reads: {}, notes: [], answers: [], items: [], photos: [], dates: []});
  for (const [path, d] of docs) {
    const [col, id] = path.split('/');
    if (path === 'couple/info') S.info = d || {};
    else if (path === 'couple/status') S.status = d;
    else if (col === 'people') S.nick[id] = d.nick;
    else if (col === 'moods') S.moods[id] = d;
    else if (col === 'sleep') S.sleep[id] = d;
    else if (col === 'reads') S.reads[id] = d.at;
    else if (col === 'notes') S.notes.push(d);
    else if (col === 'answers') S.answers.push(d);
    else if (col === 'items') S.items.push(d);
    else if (col === 'photos') { if (safeUrl(d.url)) S.photos.push(d); }
    else if (col === 'dates') { if (d.date) S.dates.push(d); }
    else if (col === 'locs') { if (typeof d.lat === 'number' && typeof d.lng === 'number') S.locs[id] = d; }
  }
  S.photos.sort((a, b) => b.at - a.at);
}
let raf = 0;
function refresh() { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; rebuild(); renderAll(); markRead(); }); }

/* ---------- pluie de cœurs ---------- */
let pendingRain = null;
function rain(e, n) {
  if (document.hidden) { pendingRain = [e, n]; return; }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) n = Math.min(n, 8);
  const box = document.createElement('div'); box.className = 'hrain'; document.body.append(box);
  const big = document.createElement('span'); big.className = 'pop'; big.textContent = e; box.append(big);
  big.animate([{transform: 'scale(.2)', opacity: 0}, {transform: 'scale(1.15)', opacity: 1, offset: .35}, {transform: 'scale(1)', opacity: 1, offset: .6}, {transform: 'scale(1.4)', opacity: 0}], {duration: 1600, easing: 'ease-out', fill: 'both'});
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span'); s.textContent = Math.random() < .6 ? e : RAINMIX[Math.floor(Math.random() * RAINMIX.length)];
    s.style.left = (Math.random() * 100) + '%'; s.style.fontSize = (22 + Math.random() * 36) + 'px'; box.append(s);
    const drift = (Math.random() - .5) * 140, rot = (Math.random() - .5) * 70;
    s.animate([{transform: 'translate(0,0) scale(.6)', opacity: 0}, {opacity: 1, offset: .12}, {transform: `translate(${drift}px,-115vh) scale(1.1) rotate(${rot}deg)`, opacity: .85}], {duration: 2600 + Math.random() * 2200, delay: Math.random() * 1400, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'both'});
  }
  try { navigator.vibrate?.([60, 40, 60]); } catch (_) {}
  setTimeout(() => box.remove(), 5600);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && pendingRain) { const p = pendingRain; pendingRain = null; setTimeout(() => rain(...p), 300); } });
// Renvoie le cœur à faire pleuvoir si ce changement en apporte un nouveau.
function heartOf(path, d, prev) {
  if (!d) return null;
  const col = path.split('/')[0];
  if (col === 'notes') return prev || d.kind ? null : heartIn(d.text);
  if (col === 'moods' || path === 'couple/status') return prev && prev.at === d.at ? null : heartIn(d.emoji);
  return null;
}
const authorOf = (path, d) => path.startsWith('moods/') ? path.split('/')[1] : d.by;

/* ---------- Supabase ---------- */
const CFG = window.ND_CONFIG || {};
const configured = /^https:\/\//.test(CFG.url || '') && CFG.key && !/COLLE_ICI/.test(CFG.key);

async function save(path, data) {
  if (!sb || !couple) { banner('Pas encore connecté.'); return false; }
  const h = heartOf(path, data, docs.get(path)); if (h) rain(h, 18);
  docs.set(path, data); refresh();
  const {error} = await sb.from('docs').upsert({couple, path, data, updated_at: new Date().toISOString()});
  if (error) { banner('Enregistrement impossible : ' + error.message); return false; }
  return true;
}
async function del(path) {
  if (!sb) return;
  docs.delete(path); refresh();
  const {error} = await sb.from('docs').delete().eq('couple', couple).eq('path', path);
  if (error) banner('Suppression impossible : ' + error.message);
}
async function loadAll() {
  const fresh = new Map(); let from = 0;
  for (;;) {
    const {data, error} = await sb.from('docs').select('path,data').eq('couple', couple).order('path').range(from, from + 999);
    if (error) { banner('Impossible de charger vos données : ' + error.message); return; }
    data.forEach(r => fresh.set(r.path, r.data));
    if (data.length < 1000) break; from += 1000;
  }
  if (loaded) { for (const [k, v] of fresh) { const h = heartOf(k, v, docs.get(k)); if (h && authorOf(k, v) !== uid && Date.now() - (v.at || 0) < 600000) { rain(h, 45); break; } } }
  docs.clear(); fresh.forEach((v, k) => docs.set(k, v)); loaded = true; banner(''); refresh();
}
let channel = null;
function subscribe() {
  if (channel) sb.removeChannel(channel);
  channel = sb.channel('nd-' + couple)
    .on('postgres_changes', {event: '*', schema: 'public', table: 'docs', filter: 'couple=eq.' + couple}, onChange)
    .on('postgres_changes', {event: 'DELETE', schema: 'public', table: 'docs'}, onChange)
    .subscribe();
}
function onChange(p) {
  if (p.eventType === 'DELETE') { const o = p.old || {}; if (o.couple === couple && o.path) { docs.delete(o.path); refresh(); } return; }
  const n = p.new || {}; if (n.couple !== couple || !n.path) return;
  const d = n.data || {}; const h = heartOf(n.path, d, docs.get(n.path));
  if (h && authorOf(n.path, d) !== uid && Date.now() - (d.at || 0) < 600000) rain(h, 45);
  docs.set(n.path, d); refresh();
}
const extOf = t => ({'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3', 'audio/webm': 'webm', 'audio/ogg': 'ogg'}[(t || '').split(';')[0]] || 'bin');
async function upload(blob) {
  if (blob.size > 50 * 1024 * 1024) throw new Error('Fichier trop lourd (50 Mo max).');
  const file = couple + '/' + rid() + '.' + extOf(blob.type);
  const {error} = await sb.storage.from('media').upload(file, blob, {contentType: (blob.type || 'application/octet-stream').split(';')[0], upsert: false});
  if (error) throw error;
  return {url: sb.storage.from('media').getPublicUrl(file).data.publicUrl, file};
}
async function removeFile(file) { if (sb && file) await sb.storage.from('media').remove([file]).catch(() => {}); }

async function connect() {
  if (!configured) { renderOnb(); return; }
  sb = supabase.createClient(CFG.url, CFG.key, {auth: {persistSession: true, autoRefreshToken: true}}); window.__ndSb = sb;
  let {data: {session}} = await sb.auth.getSession();
  if (!session) {
    const r = await sb.auth.signInAnonymously();
    if (r.error) { banner('Connexion impossible : ' + r.error.message + ' (as-tu activé les connexions anonymes ?)'); return; }
  }
  if (couple) {
    const {data: ok, error} = await sb.rpc('join_couple', {c: couple});
    if (error || !ok) { banner('Impossible de rejoindre votre espace : ' + (error?.message || 'code invalide')); }
    await loadAll(); subscribe();
  }
  renderOnb();
}
async function joinCode(code) {
  code = (code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length < 10) { $('joinErr').textContent = 'Le code doit faire au moins 10 caractères.'; return false; }
  if (!sb) { $('joinErr').textContent = 'Connexion en cours, réessaie dans un instant.'; return false; }
  const {data: ok, error} = await sb.rpc('join_couple', {c: code});
  if (error || !ok) { $('joinErr').textContent = 'Impossible : ' + (error?.message || 'code invalide'); return false; }
  couple = code; store.set('nd_couple', code); uid = store.get(meKey());
  await loadAll(); subscribe(); renderOnb(); return true;
}
function newCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const r = crypto.getRandomValues(new Uint32Array(12)); return [...r].map(x => A[x % A.length]).join(''); }

/* ---------- navigation ---------- */
const PAGES = ['accueil', 'messages', 'reels', 'musique', 'nous', 'listes', 'photos'];
function route() {
  let p = (location.hash || '#accueil').slice(1); if (!PAGES.includes(p)) p = 'accueil'; page = p;
  const pid = p === 'messages' ? 'chat' : p;
  document.querySelectorAll('.panel').forEach(s => s.classList.toggle('on', s.id === 'p-' + pid));
  document.querySelectorAll('nav.bar a').forEach(a => a.classList.toggle('on', a.dataset.p === p));
  document.body.classList.toggle('chatting', p === 'messages'); $('composer').hidden = p !== 'messages';
  if (p === 'messages') { renderChat(true); markRead(); }
  window.ND?.reels?.shown(p === 'reels');
  window.ND?.music?.reels(p === 'reels'); window.ND?.music?.shown(p === 'musique');
  renderBadge();
}
addEventListener('hashchange', () => { route(); if (page !== 'messages') scrollTo(0, 0); });

/* ---------- accueil / onboarding ---------- */
function renderOnb() {
  const steps = ['stepCfg', 'step0', 'stepCode', 'step1', 'step2'];
  let st = null;
  if (!configured) st = 'stepCfg';
  else if (!couple) st = 'step0';
  else if (showCode) st = 'stepCode';
  else if (loaded && (!uid || !S.nick[uid])) st = 'step1';
  else if (loaded && !S.info.since) st = 'step2';
  steps.forEach(s => $(s).hidden = s !== st);
  $('onb').hidden = !st;
  if (st === 'step1') {
    const ids = Object.keys(S.nick);
    $('whoList').innerHTML = ids.length ? ids.map(id => `<button type="button" class="soft" data-id="${esc(id)}">Je suis ${esc(S.nick[id])}</button>`).join('') : '';
  }
  if (couple) $('codeShow').value = couple;
}
$('create').addEventListener('click', async () => { const c = newCode(); if (await joinCode(c)) { showCode = true; $('newCode').textContent = c; renderOnb(); } });
$('join').addEventListener('click', () => joinCode($('codeIn').value));
$('codeIn').addEventListener('keydown', e => { if (e.key === 'Enter') joinCode($('codeIn').value); });
const copy = async (t, btn) => { try { await navigator.clipboard.writeText(t); const l = btn.textContent; btn.textContent = 'Copié ✓'; setTimeout(() => btn.textContent = l, 1400); } catch (e) {} };
$('copyNew').addEventListener('click', e => copy(couple, e.target));
$('codeCopy').addEventListener('click', e => copy(couple, e.target));
$('codeDone').addEventListener('click', () => { showCode = false; renderOnb(); });
$('whoList').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (!b) return; uid = b.dataset.id; store.set(meKey(), uid); refresh(); renderOnb(); window.__ndNotifCheck?.(); });
$('saveNick').addEventListener('click', async () => { const v = $('myNick').value.trim(); if (!v) return; const id = rid(); uid = id; store.set(meKey(), id); await save('people/' + id, {nick: v, at: Date.now()}); renderOnb(); window.__ndNotifCheck?.(); });
$('myNick').addEventListener('keydown', e => { if (e.key === 'Enter') $('saveNick').click(); });
$('saveSince').addEventListener('click', async () => { const v = $('sinceIn').value; if (v) { await save('couple/info', {...S.info, since: v}); renderOnb(); } });
$('sinceEditSave').addEventListener('click', () => { const v = $('sinceEdit').value; if (v) save('couple/info', {...S.info, since: v}); });
$('switchMe').addEventListener('click', () => { uid = null; store.set(meKey(), null); renderOnb(); });
$('leave').addEventListener('click', () => { if (!confirm('Quitter cet espace sur ce téléphone ? Vos données restent en ligne, il faudra le code pour revenir.')) return; store.set('nd_couple', null); couple = null; uid = null; docs.clear(); loaded = false; if (channel) sb.removeChannel(channel); refresh(); renderOnb(); });

const src = p => safeUrl(p.url);
function renderHero() {
  const ids = Object.keys(S.nick); $('who').textContent = ids.length ? ids.map(realName).join(' & ') + ' 💞' : 'Nous deux 💞';
  const s = S.info.since;
  if (s) {
    const a = parseDay(s), b = parseDay(today()); $('days').textContent = Math.round((b - a) / 864e5).toLocaleString('fr-FR');
    let y = b.getFullYear() - a.getFullYear(), m = b.getMonth() - a.getMonth(), d = b.getDate() - a.getDate();
    if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); } if (m < 0) { y--; m += 12; }
    const p = []; if (y) p.push(y + (y > 1 ? ' ans' : ' an')); if (m) p.push(m + ' mois'); if (d || !p.length) p.push(d + (d > 1 ? ' jours' : ' jour'));
    $('det').textContent = p.join(', ') + ' · depuis le ' + a.toLocaleDateString('fr-FR', {day: 'numeric', month: 'long', year: 'numeric'});
    if (document.activeElement !== $('sinceEdit')) $('sinceEdit').value = s;
  } else { $('days').textContent = '–'; $('det').textContent = ''; }
  const st = S.status; $('sitE').textContent = st?.emoji || '💞'; $('sitT').textContent = st?.text || 'Notre situation';
  $('sitBy').textContent = st ? (nameOf(st.by) + ' · ' + when(st.at)) : 'Touchez pour la choisir';
  const ph = S.photos[0]; $('hero').style.backgroundImage = ph ? `url("${src(ph)}")` : '';
}

/* situation */
$('sitCats').innerHTML = SITS.map(([c, es]) => `<div class="cat">${esc(c)}</div><div class="egrid">${es.map(e => `<button type="button" data-e="${e}" aria-label="${e}">${e}</button>`).join('')}</div>`).join('');
$('sitOpen').addEventListener('click', () => { $('sitWord').value = S.status?.text || ''; $('sitCats').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.e === S.status?.emoji)); $('sitDlg').hidden = false; });
$('sitClose').addEventListener('click', () => $('sitDlg').hidden = true);
$('sitDlg').addEventListener('click', e => { if (e.target.id === 'sitDlg') $('sitDlg').hidden = true; });
$('sitCats').addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; pop(b); $('sitDlg').hidden = true; await save('couple/status', {emoji: b.dataset.e, text: $('sitWord').value.trim(), by: uid, at: Date.now()}); });

/* humeurs */
$('moodPick').innerHTML = MOODS.map(e => `<button class="ebtn" type="button" data-e="${e}" aria-label="${e}">${e}</button>`).join('');
$('moodPick').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pop(b); save('moods/' + uid, {emoji: b.dataset.e, at: Date.now()}); });
const sleepLine = id => { const z = S.sleep[id]; if (!z) return ''; const t = new Date(z.at); const h = pad(t.getHours()) + ':' + pad(t.getMinutes()); const old = Date.now() - z.at > 864e5; return `<span class="zz ${z.state === 'asleep' ? 'dodo' : ''}">${z.state === 'asleep' ? '😴 Dort' : '☀️ Réveillé·e'} ${old ? 'le ' + esc(when(z.at)) : 'depuis ' + h}</span>`; };
async function setSleep(state) {
  if (!uid) return;
  if (S.sleep[uid]?.state === state && Date.now() - S.sleep[uid].at < 6e4) return;
  const at = Date.now();
  if (await save('sleep/' + uid, {state, at})) { const id = rid(); await save('notes/' + id, {id, by: uid, text: state === 'asleep' ? '😴 Je dors, bonne nuit' : '☀️ Je suis réveillé·e', gesture: true, at: at + 1}); }
}
$('wakeBtn').addEventListener('click', e => { pop(e.currentTarget); setSleep('awake'); });
$('sleepBtn').addEventListener('click', e => { pop(e.currentTarget); setSleep('asleep'); });
function renderMoods() {
  const ids = [...new Set([uid, ...Object.keys(S.nick)])].filter(Boolean).slice(0, 2); while (ids.length < 2) ids.push('?');
  $('moods').innerHTML = ids.map(id => { const m = S.moods[id]; return `<div class="mood"><div class="e">${m ? esc(m.emoji) : '🤍'}</div><b>${esc(id === '?' ? 'En attente…' : realName(id))}</b><span class="mute">${m ? esc(when(m.at)) : 'pas encore'}</span>${sleepLine(id)}</div>`; }).join('');
  const z = S.sleep[uid]?.state; $('wakeBtn').classList.toggle('on', z === 'awake'); $('sleepBtn').classList.toggle('on', z === 'asleep');
  const mine = S.moods[uid]?.emoji; [...$('moodPick').children].forEach(b => b.classList.toggle('on', b.dataset.e === mine));
}

/* photos */
function renderPhotos() {
  const ph = S.photos;
  $('widget').innerHTML = ph.length ? ph.slice(0, 5).map(p => `<img src="${esc(src(p))}" alt="" data-p="${esc(p.id)}" loading="lazy">`).join('') : '<a href="#photos" class="empty" style="grid-column:1/-1;text-decoration:none">📷 Ajoutez votre première photo</a>';
  $('grid').innerHTML = ph.length ? ph.map(p => `<img src="${esc(src(p))}" alt="" data-p="${esc(p.id)}" loading="lazy">`).join('') : '<p class="empty" style="grid-column:1/-1">L’album est vide pour l’instant.</p>';
}
const openLb = e => { const i = e.target.closest('[data-p]'); if (!i) return; lbPhoto = S.photos.find(p => p.id === i.dataset.p); if (!lbPhoto) return; $('lbImg').src = src(lbPhoto); $('lbCap').textContent = 'Ajoutée par ' + nameOf(lbPhoto.by) + ' · ' + when(lbPhoto.at); $('lbDel').hidden = lbPhoto.by !== uid; $('lb').hidden = false; };
$('widget').addEventListener('click', openLb); $('grid').addEventListener('click', openLb);
$('lbClose').addEventListener('click', () => $('lb').hidden = true);
$('lbDel').addEventListener('click', async () => { if (!lbPhoto) return; const p = lbPhoto; $('lb').hidden = true; await del('photos/' + p.id); removeFile(p.file); });
addEventListener('keydown', e => { if (e.key === 'Escape') { $('lb').hidden = true; $('sitDlg').hidden = true; } });
async function shrink(file) { try { const bm = await createImageBitmap(file); const k = Math.min(1, 1600 / Math.max(bm.width, bm.height)); const c = document.createElement('canvas'); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); return await new Promise(r => c.toBlob(b => r(b || file), 'image/jpeg', .85)); } catch (e) { return file; } }
$('upIn').addEventListener('change', async e => {
  const files = [...e.target.files]; e.target.value = ''; if (!files.length) return; let n = 0;
  for (const f of files) { $('upState').textContent = 'Envoi ' + (n + 1) + '/' + files.length + '…';
    try { const r = await upload(await shrink(f)); const id = rid(); await save('photos/' + id, {id, url: r.url, file: r.file, by: uid, at: Date.now()}); n++; }
    catch (err) { $('upState').textContent = err?.message || 'Envoi impossible.'; return; } }
  $('upState').textContent = n + ' photo' + (n > 1 ? 's' : '') + ' ajoutée' + (n > 1 ? 's' : '') + ' ✓';
});

/* dates */
function nextOcc(ds) { const t = parseDay(today()), o = parseDay(ds); let n = new Date(t.getFullYear(), o.getMonth(), o.getDate()); if (n < t) n = new Date(t.getFullYear() + 1, o.getMonth(), o.getDate()); return Math.round((n - t) / 864e5); }
function renderDates() {
  const list = S.dates.map(d => ({...d, n: nextOcc(d.date)}));
  if (S.info.since) { const a = parseDay(S.info.since), t = parseDay(today()); list.push({title: 'Notre anniversaire', emoji: '💍', n: nextOcc(S.info.since), fixed: 1}); let m = new Date(t.getFullYear(), t.getMonth(), a.getDate()); if (m < t) m = new Date(t.getFullYear(), t.getMonth() + 1, a.getDate()); const mn = Math.round((m - t) / 864e5); if (mn !== nextOcc(S.info.since)) list.push({title: 'Notre mois-iversaire', emoji: '💞', n: mn, fixed: 1}); }
  list.sort((a, b) => a.n - b.n);
  $('dates').innerHTML = list.length ? list.slice(0, 6).map(d => `<div class="date"><span class="e">${esc(d.emoji || '📅')}</span><span>${esc(d.title)}</span><span class="d">${d.n === 0 ? "Aujourd'hui 🎉" : d.n === 1 ? 'Demain' : 'dans ' + d.n + ' j'}</span>${d.fixed ? '' : `<button class="x" type="button" data-del="${esc(d.id)}" aria-label="Supprimer">×</button>`}</div>`).join('') : '<p class="empty">Aucune date pour l’instant.</p>';
}
$('dates').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (b) del('dates/' + b.dataset.del); });
$('dAdd').addEventListener('click', async () => { const t = $('dTitle').value.trim(), d = $('dDate').value; if (!t || !d) return; const id = rid(); const emo = /anniv/i.test(t) ? '🎂' : /voyage|vacances/i.test(t) ? '✈️' : /concert/i.test(t) ? '🎤' : '📅'; $('dTitle').value = ''; $('dDate').value = ''; $('dAdd').closest('details').open = false; await save('dates/' + id, {id, title: t, date: d, emoji: emo, by: uid}); });

/* question du jour */
function qFor(day) { const n = Math.floor(parseDay(day).getTime() / 864e5 + 0.5); return QS[((n % QS.length) + QS.length) % QS.length]; }
let editing = false;
function renderQuestion() {
  const day = today(); $('qDate').textContent = 'Question du jour · ' + parseDay(day).toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long'}); $('qText').textContent = qFor(day);
  const todays = S.answers.filter(a => a.day === day); const mine = todays.find(a => a.by === uid); const others = todays.filter(a => a.by !== uid);
  $('qForm').hidden = !!mine && !editing;
  $('qAnswers').innerHTML = (mine && !editing ? `<div class="ans"><b>Toi · <a href="#" id="qEdit" style="color:#fff">modifier</a></b>${esc(mine.text)}</div>` : '') + (others.length ? others.map(o => mine ? `<div class="ans"><b>${esc(realName(o.by))}</b>${esc(o.text)}</div>` : `<div class="ans"><b>🔒 ${esc(realName(o.by))} a répondu</b>Réponds pour voir sa réponse.</div>`).join('') : (mine ? '<p class="mute" style="margin-top:10px">En attente de sa réponse…</p>' : ''));
  const days = [...new Set(S.answers.map(a => a.day).filter(d => d < day))].sort().reverse().slice(0, 20);
  $('qPast').innerHTML = days.length ? days.map(d => `<div style="margin:12px 0"><div class="mute">${esc(parseDay(d).toLocaleDateString('fr-FR', {day: 'numeric', month: 'long'}))}</div><b style="font-weight:600">${esc(qFor(d))}</b>${S.answers.filter(a => a.day === d).map(a => `<div class="note" style="max-width:100%"><b style="font-weight:600;font-size:13px">${esc(realName(a.by))}</b><br>${esc(a.text)}</div>`).join('')}</div>`).join('') : '<p class="empty">Vos réponses passées apparaîtront ici.</p>';
}
$('qAnswers').addEventListener('click', e => { if (e.target.id === 'qEdit') { e.preventDefault(); editing = true; const m = S.answers.find(a => a.day === today() && a.by === uid); $('qIn').value = m?.text || ''; renderQuestion(); $('qIn').focus(); } });
$('qSave').addEventListener('click', async () => { const v = $('qIn').value.trim(); if (!v) return; const day = today(); editing = false; $('qIn').value = ''; await save('answers/' + day + '_' + uid, {day, by: uid, text: v, at: Date.now()}); });

/* ---------- messagerie ---------- */
$('gestures').innerHTML = GESTURES.map(([e, t]) => `<button class="gest" type="button" data-e="${e}" data-t="${esc(t)}"><span>${e}</span>${esc(t)}</button>`).join('');
$('hearts').innerHTML = HEARTS.map(e => `<button class="ebtn" type="button" data-e="${e}" aria-label="${e}">${e}</button>`).join('');
$('gToggle').addEventListener('click', () => { const h = !$('gestures').hidden; $('gestures').hidden = h; $('hearts').hidden = h; });
$('hearts').addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; pop(b); $('gestures').hidden = true; $('hearts').hidden = true; const id = rid(); await save('notes/' + id, {id, by: uid, text: b.dataset.e, gesture: true, at: Date.now()}); });
$('gestures').addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; pop(b); $('gestures').hidden = true; $('hearts').hidden = true; const id = rid(); await save('notes/' + id, {id, by: uid, text: b.dataset.e + ' ' + b.dataset.t, gesture: true, at: Date.now()}); });
const nearBottom = () => innerHeight + scrollY >= document.body.scrollHeight - 160;
let lastCount = 0;
const fmtDur = s => Math.floor(s / 60) + ':' + pad(Math.floor(s % 60));
function renderChat(force) {
  const other = Object.keys(S.nick).find(id => id !== uid);
  $('chatName').textContent = other ? realName(other) : 'Ton cœur'; $('chatAv').textContent = S.moods[other]?.emoji || '💞';
  const m = S.moods[other]; $('chatSub').textContent = m ? 'humeur · ' + when(m.at) : '';
  const list = [...S.notes].sort((a, b) => a.at - b.at).slice(-300);
  const otherRead = other ? (S.reads[other] || 0) : 0; let lastMine = null; list.forEach(n => { if (n.by === uid) lastMine = n; });
  let prevDay = ''; const stick = force || nearBottom() || (list.length > lastCount && list[list.length - 1]?.by === uid);
  $('msgs').innerHTML = list.length ? list.map(n => {
    const d = new Date(n.at); const dk = d.toDateString(); let h = '';
    if (dk !== prevDay) { prevDay = dk; h += `<div class="day">${esc(dk === new Date().toDateString() ? "Aujourd'hui" : d.toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long'}))}</div>`; }
    const me = n.by === uid; const u = esc(safeUrl(n.url)); let body;
    if (n.kind === 'photo') body = `<div class="bub media"><img src="${u}" alt="" loading="lazy" data-full="1"></div>`;
    else if (n.kind === 'video') body = `<div class="bub media"><video src="${u}" controls playsinline preload="metadata"></video></div>`;
    else if (n.kind === 'vnote') body = `<div class="bub vnote"><video src="${u}" controls playsinline preload="metadata"></video></div>`;
    else if (n.kind === 'share') { const th = window.ND?.reels?.thumbOf(n) || ''; body = `<a class="bub sharecard" href="#reels">${th ? `<img src="${esc(th)}" alt="" loading="lazy">` : '<div class="shph">🎬</div>'}<span>🎬 ${esc(n.title || 'Vidéo partagée')}<small>Regarder dans Reels ▶</small></span></a>`; }
    else if (n.kind === 'audio') body = `<div class="bub audio"><audio src="${u}" controls preload="metadata"></audio></div>`;
    else body = `<div class="bub ${n.gesture ? 'big' : ''}">${esc(n.text).replace(/\n/g, '<br>')}</div>`;
    const extra = n.kind === 'audio' && n.dur ? ' · 🎙️ ' + fmtDur(n.dur) : '';
    const seen = me && n === lastMine && otherRead >= n.at ? ' · Vu ✓' : '';
    return h + `<div class="m ${me ? 'me' : ''}">${body}<span class="t">${esc(pad(d.getHours()) + ':' + pad(d.getMinutes()))}${extra}${seen}</span></div>`;
  }).join('') : '<p class="empty" style="text-align:center;margin-top:30px">Aucun message pour l’instant.<br>Dis-lui bonjour 💌</p>';
  if (page === 'messages' && stick) requestAnimationFrame(() => scrollTo(0, document.body.scrollHeight));
  lastCount = list.length; renderBadge();
}
function renderBadge() { const r = S.reads[uid] || 0; const n = S.notes.filter(x => x.by !== uid && x.at > r).length; $('badge').textContent = n > 9 ? '9+' : n; $('badge').hidden = !n || page === 'messages'; }
let readTimer = null;
function markRead() {
  if (!uid || !sb || page !== 'messages' || document.hidden) return;
  const last = S.notes.reduce((m, n) => n.by !== uid ? Math.max(m, n.at) : m, 0);
  if (last && last > (S.reads[uid] || 0)) { clearTimeout(readTimer); readTimer = setTimeout(() => save('reads/' + uid, {at: last}), 400); }
}
$('msgs').addEventListener('click', e => { const i = e.target.closest('img[data-full]'); if (!i) return; $('lbImg').src = i.src; $('lbCap').textContent = ''; $('lbDel').hidden = true; lbPhoto = null; $('lb').hidden = false; });
function grow() { const t = $('mIn'); t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 120) + 'px'; const has = !!t.value.trim(); $('mSend').hidden = !has; $('mMic').hidden = has; }
const sendText = async () => { const v = $('mIn').value.trim(); if (!v) return; $('mIn').value = ''; grow(); const id = rid(); if (!await save('notes/' + id, {id, by: uid, text: v, at: Date.now()})) { $('mIn').value = v; grow(); } };
$('mSend').addEventListener('click', sendText);
$('mIn').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer:fine)').matches) { e.preventDefault(); sendText(); } });
$('mIn').addEventListener('input', grow);
async function sendMedia(files, vnote) {
  if (!files.length) return; const st = $('sending'); st.hidden = false;
  for (const [i, f] of files.entries()) {
    const isVid = /^video\//.test(f.type);
    st.textContent = (isVid ? 'Envoi de la vidéo' : 'Envoi de la photo') + (files.length > 1 ? ` ${i + 1}/${files.length}` : '') + '…';
    try { const r = await upload(isVid ? f : await shrink(f)); const id = rid(); await save('notes/' + id, {id, by: uid, kind: vnote ? 'vnote' : isVid ? 'video' : 'photo', url: r.url, file: r.file, at: Date.now()}); }
    catch (err) { st.textContent = err?.message || 'Envoi impossible.'; return; }
  }
  st.hidden = true;
}
$('mFile').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; sendMedia(f, false); });
$('mCam').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; sendMedia(f, true); });

/* vocaux */
let rec = null, recStream = null, chunks = [], recStart = 0, recTick = null;
function recUI(on) { $('recBar').hidden = !on; $('mainRow').hidden = on; }
$('mMic').addEventListener('click', async () => {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { banner('Ton navigateur ne permet pas d’enregistrer des vocaux.'); return; }
  try { recStream = await navigator.mediaDevices.getUserMedia({audio: true}); }
  catch (e) { banner('Autorise le micro pour envoyer des vocaux (Réglages du téléphone > Safari > Micro).'); return; }
  const mt = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
  rec = new MediaRecorder(recStream, mt ? {mimeType: mt} : undefined); chunks = [];
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  rec.start(250); recStart = Date.now(); recUI(true); $('recTime').textContent = '0:00';
  recTick = setInterval(() => { const s = (Date.now() - recStart) / 1000; $('recTime').textContent = fmtDur(s); if (s >= 300) stopRec(true); }, 250);
});
function stopRec(send) {
  if (!rec) return; clearInterval(recTick); const r = rec; rec = null; recUI(false);
  r.onstop = async () => {
    recStream?.getTracks().forEach(t => t.stop()); recStream = null;
    const dur = (Date.now() - recStart) / 1000;
    if (!send || dur < 1) return;
    const blob = new Blob(chunks, {type: (r.mimeType || 'audio/mp4').split(';')[0]});
    const st = $('sending'); st.hidden = false; st.textContent = 'Envoi du vocal…';
    try { const up = await upload(blob); const id = rid(); await save('notes/' + id, {id, by: uid, kind: 'audio', url: up.url, file: up.file, dur: Math.round(dur), at: Date.now()}); st.hidden = true; }
    catch (err) { st.textContent = err?.message || 'Envoi impossible.'; }
  };
  r.stop();
}
$('recSend').addEventListener('click', () => stopRec(true));
$('recCancel').addEventListener('click', () => stopRec(false));

/* localisation */
const LOC_ON = () => store.get('nd_loc_' + couple) === '1';
let watchId = null, lastSent = 0, map = null, layer = null, fitted = '';
function haversine(a, b) { const R = 6371, r = x => x * Math.PI / 180; const dLa = r(b.lat - a.lat), dLo = r(b.lng - a.lng); const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
const fmtKm = k => k < 1 ? Math.round(k * 1000) + ' m' : (k < 10 ? k.toFixed(1).replace('.', ',') : Math.round(k).toLocaleString('fr-FR')) + ' km';
function sendPos(p, force) {
  const now = Date.now(); if (!force && now - lastSent < 60000) return; lastSent = now;
  save('locs/' + uid, {lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5), acc: Math.round(p.coords.accuracy || 0), at: now});
}
function startWatch() {
  if (!navigator.geolocation || watchId !== null || !uid) return;
  watchId = navigator.geolocation.watchPosition(p => sendPos(p, false), err => {
    if (err.code === 1) { store.set('nd_loc_' + couple, null); stopWatch(); $('locNote').textContent = 'Localisation refusée. Autorise-la dans les Réglages du téléphone (Confidentialité, puis Service de localisation, puis Safari).'; renderLoc(); }
  }, {enableHighAccuracy: true, maximumAge: 30000, timeout: 20000});
}
function stopWatch() { if (watchId !== null) navigator.geolocation.clearWatch(watchId); watchId = null; }
$('locShare').addEventListener('click', () => {
  if (!navigator.geolocation) { banner('Ton téléphone ne permet pas la localisation ici.'); return; }
  $('locShare').textContent = 'Localisation…';
  navigator.geolocation.getCurrentPosition(p => { store.set('nd_loc_' + couple, '1'); sendPos(p, true); startWatch(); renderLoc(); },
    err => { $('locNote').textContent = err.code === 1 ? 'Localisation refusée. Autorise-la dans les Réglages du téléphone (Confidentialité, puis Service de localisation).' : 'Position introuvable, réessaie dehors ou avec le Wi-Fi activé.'; renderLoc(); },
    {enableHighAccuracy: true, timeout: 20000});
});
$('locStop').addEventListener('click', () => { store.set('nd_loc_' + couple, null); stopWatch(); del('locs/' + uid); });
function renderLoc() {
  const on = couple && LOC_ON();
  $('locShare').textContent = on ? '📍 Mettre à jour' : 'Partager ma position';
  $('locStop').hidden = !on;
  if (on) startWatch(); else stopWatch();
  const ids = Object.keys(S.locs);
  $('locList').innerHTML = ids.length ? ids.map(id => { const l = S.locs[id]; return `<div>${esc(S.moods[id]?.emoji || '📍')} <b style="color:var(--ink);font-weight:600">${esc(realName(id))}</b> · ${esc(when(l.at))}</div>`; }).join('') : 'Personne ne partage sa position pour l’instant.';
  const pair = ids.length >= 2 ? haversine(S.locs[ids[0]], S.locs[ids[1]]) : null;
  $('dist').textContent = pair != null ? fmtKm(pair) : '';
  $('map').hidden = !ids.length;
  if (!ids.length || !window.L) return;
  if (!map) {
    map = L.map('map', {zoomControl: false, attributionControl: true});
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '© OpenStreetMap'}).addTo(map);
    layer = L.layerGroup().addTo(map);
  }
  layer.clearLayers();
  const pts = ids.map(id => { const l = S.locs[id]; const ic = L.divIcon({className: '', html: `<div class="pin"><span>${esc(S.moods[id]?.emoji || '💗')}</span><b>${esc(realName(id))}</b></div>`, iconSize: [0, 0]}); L.marker([l.lat, l.lng], {icon: ic}).addTo(layer); return [l.lat, l.lng]; });
  const key = pts.map(p => p.join(',')).join('|');
  if (key !== fitted) { fitted = key; setTimeout(() => { map.invalidateSize(); if (pts.length > 1) map.fitBounds(pts, {padding: [50, 50], maxZoom: 15}); else map.setView(pts[0], 14); }, 50); }
}

/* listes */
function renderLists() {
  $('lTabs').innerHTML = LISTS.map(([k, l]) => { const c = S.items.filter(i => i.list === k && !i.done).length; return `<button class="tab ${k === listTab ? 'on' : ''}" type="button" data-k="${k}">${l}${c ? ' · ' + c : ''}</button>`; }).join('');
  const its = S.items.filter(i => i.list === listTab).sort((a, b) => (a.done - b.done) || (b.at - a.at));
  $('items').innerHTML = its.length ? its.map(i => `<div class="item ${i.done ? 'done' : ''}"><button class="check" type="button" data-t="${esc(i.id)}" aria-label="Fait">${i.done ? '✓' : ''}</button><span>${esc(i.text)}</span><button class="x" type="button" data-d="${esc(i.id)}" aria-label="Supprimer">×</button></div>`).join('') : '<p class="empty">Rien ici pour l’instant.</p>';
}
$('lTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; listTab = b.dataset.k; renderLists(); });
$('items').addEventListener('click', e => { const t = e.target.closest('[data-t]'), d = e.target.closest('[data-d]'); if (t) { const i = S.items.find(x => x.id === t.dataset.t); if (i) save('items/' + i.id, {...i, done: !i.done}); } if (d) del('items/' + d.dataset.d); });
const addItem = async () => { const v = $('lIn').value.trim(); if (!v) return; const id = rid(); $('lIn').value = ''; await save('items/' + id, {id, list: listTab, text: v, done: false, by: uid, at: Date.now()}); };
$('lAdd').addEventListener('click', addItem); $('lIn').addEventListener('keydown', e => { if (e.key === 'Enter') addItem(); });

function renderAll() { renderLoc(); renderHero(); renderMoods(); renderDates(); renderQuestion(); renderChat(); renderLists(); renderPhotos(); renderOnb(); window.ND?.reels?.changed(); window.ND?.music?.changed(); }

window.ND = {esc, rid, when, save, del, realName, docs, get S() { return S; }, get uid() { return uid; }};

/* resynchronise quand on revient sur l'appli */
document.addEventListener('visibilitychange', () => { if (!document.hidden && sb && couple) { loadAll(); subscribe(); } markRead(); });

route(); renderAll();
connect().catch(e => banner('Erreur de connexion : ' + (e?.message || e)));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();

/* ---------- notifications ---------- */
(() => {
  const $ = s => document.getElementById(s);
  const CFG = window.ND_CONFIG || {};
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map(c => c.charCodeAt(0))); };
  function show(txt, btn) { $('notifCard').hidden = false; $('notifTxt').textContent = txt; $('notifBtn').hidden = !btn; if (btn) $('notifBtn').textContent = btn; }
  async function saveSub(sub) {
    const couple = localStorage.getItem('nd_couple'); const me = couple && localStorage.getItem('nd_me_' + couple);
    if (!window.__ndSb || !couple || !me) return false;
    const {error} = await window.__ndSb.from('push_subs').upsert({endpoint: sub.endpoint, couple, person: me, sub: sub.toJSON(), updated_at: new Date().toISOString()});
    if (error) { show('Erreur : ' + error.message, 'Réessayer'); return false; }
    return true;
  }
  async function enable() {
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { show('Notifications refusées. Tu peux les autoriser dans les Réglages du téléphone, puis Notifications, puis Nous deux.', null); return; }
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64(CFG.vapid)});
      if (await saveSub(sub)) { $('notifCard').hidden = true; }
    } catch (e) { show('Impossible d’activer : ' + (e.message || e), 'Réessayer'); }
  }
  async function check() {
    if (!CFG.vapid) return;
    if (ios && !standalone) { show('Pour les recevoir, ouvre l’appli depuis son icône sur l’écran d’accueil.', null); return; }
    if (!supported) { show('Ton téléphone ne gère pas les notifications web (iOS 16.4 minimum).', null); return; }
    if (Notification.permission === 'granted') {
      try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); if (sub) { await saveSub(sub); $('notifCard').hidden = true; return; } } catch (e) {}
    }
    if (Notification.permission === 'denied') { show('Notifications bloquées : autorise-les dans les Réglages du téléphone.', null); return; }
    show('Sois prévenu(e) quand ton cœur t’écrit.', 'Activer');
  }
  $('notifBtn').addEventListener('click', enable);
  window.__ndNotifCheck = check;
  setTimeout(check, 1500);
})();
