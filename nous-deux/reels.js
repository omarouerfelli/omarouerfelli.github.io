/* Nous deux — onglet Reels : YouTube Shorts « Pour toi » + vidéos partagées « De nous » */
(() => {
const $ = s => document.getElementById(s);
const ND = window.ND; if (!ND) return;
const {esc, rid, when} = ND;
const CFG = window.ND_CONFIG || {};
const THEMES = [
  ['mix', '✨ Pour toi', ''], ['humour', '😂 Humour', 'humour drôle'], ['couple', '💞 Couple', 'couple drôle mignon'],
  ['cuisine', '🍝 Cuisine', 'recette rapide'], ['sport', '⚽ Sport', 'sport incroyable'], ['voyage', '✈️ Voyages', 'voyage paysage'],
  ['animaux', '🐶 Animaux', 'animaux mignons drôles'], ['musique', '🎵 Musique', 'musique cover'], ['astuces', '💡 Astuces', 'astuce life hack']
];
const REACTS = ['❤️', '😂', '😮', '🔥', '🥺'];
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };

let mode = 'foryou', theme = store.get('nd_theme') || 'mix', search = '';
let feed = [], nextToken = null, loading = false, seenIds = new Set();
let active = -1, player = null, unmuted = false, ytReady = null, progTimer = null, lastTap = 0, tapTimer = null;

/* ---------- liens ---------- */
function parseLink(raw) {
  const url = String(raw || '').trim().match(/https?:\/\/\S+/)?.[0]; if (!url) return null;
  const yt = url.match(/(?:youtube\.com\/(?:shorts\/|watch\?(?:.*&)?v=|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return {src: 'yt', vid: yt[1], url};
  const dm = url.match(/(?:dailymotion\.com\/video\/|dai\.ly\/)(x[0-9a-zA-Z]+)/);
  if (dm) return {src: 'dm', vid: dm[1], url};
  const tt = url.match(/tiktok\.com\/.*\/video\/(\d+)/);
  if (tt) return {src: 'tt', vid: tt[1], url};
  if (/tiktok\.com/.test(url)) return {src: 'tt', vid: null, url};
  if (/instagram\.com\/(reel|p)\//.test(url)) return {src: 'ig', vid: null, url};
  return {src: 'link', vid: null, url};
}
async function resolveTikTok(info) {
  if (info.src !== 'tt' || info.vid) return info;
  try {
    const r = await fetch('https://www.tiktok.com/oembed?url=' + encodeURIComponent(info.url));
    const j = await r.json(); const id = String(j.html || '').match(/data-video-id="(\d+)"/)?.[1] || String(j.embed_product_id || '');
    if (/^\d+$/.test(id)) return {...info, vid: id, title: j.title || '', thumb: j.thumbnail_url || ''};
  } catch (e) {}
  return info;
}
const thumbOf = it => it.src === 'yt' && it.vid ? `https://i.ytimg.com/vi/${it.vid}/hqdefault.jpg` : (typeof it.thumb === 'string' && it.thumb.startsWith('https://') ? it.thumb : '');
const openUrl = it => it.src === 'dm' && it.vid ? 'https://www.dailymotion.com/video/' + it.vid : it.src === 'yt' && it.vid ? 'https://www.youtube.com/shorts/' + it.vid : (String(it.url || '').startsWith('https://') ? it.url : '#');

/* ---------- YouTube ---------- */
function loadYT() {
  if (ytReady) return ytReady;
  ytReady = new Promise(res => {
    if (window.YT?.Player) return res();
    const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { prev?.(); res(); };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s);
  });
  return ytReady;
}
const DM = {mix: {}, humour: {channel: 'fun'}, couple: {search: 'couple'}, cuisine: {search: 'recette'}, sport: {channel: 'sport'}, voyage: {channel: 'travel'}, animaux: {channel: 'animals'}, musique: {channel: 'music'}, astuces: {search: 'astuce'}};
let dmFeed = [], dmPage = 1, dmMore = true, dmLoading = false, dmSeen = new Set();
async function fetchDM(more) {
  if (dmLoading || (more && !dmMore)) return; dmLoading = true; if (!more) { dmPage = 1; dmSeen = new Set(); $('rStatus').textContent = 'Chargement…'; }
  const u = new URL('https://api.dailymotion.com/videos');
  const p = {fields: 'id,title,owner.screenname,thumbnail_720_url,aspect_ratio,duration', limit: '20', page: String(dmPage), sort: search ? 'relevance' : 'trending', language: 'fr', country: 'fr', shorter_than: '6', flags: 'no_live,exportable', family_filter: 'true'};
  const t = DM[theme] || {}; if (search) p.search = search; else { if (t.channel) p.channel = t.channel; if (t.search) p.search = t.search; }
  Object.entries(p).forEach(([k, v]) => u.searchParams.set(k, v));
  let j;
  try { const r = await fetch(u); j = await r.json(); if (j.error) throw new Error(j.error.message || 'erreur'); }
  catch (e) { dmLoading = false; $('rStatus').textContent = 'Dailymotion : ' + (e.message || 'erreur de connexion'); return; }
  const items = (j.list || []).filter(x => x.id && !dmSeen.has(x.id)).map(x => ({src: 'dm', vid: x.id, title: x.title || '', channel: x['owner.screenname'] || '', thumb: x.thumbnail_720_url || '', vert: (x.aspect_ratio || 1.7) < 1}));
  items.forEach(x => dmSeen.add(x.vid)); dmMore = !!j.has_more; dmPage++;
  dmFeed = more ? dmFeed.concat(items) : items; dmLoading = false; $('rStatus').textContent = dmFeed.length ? '' : 'Aucune vidéo trouvée.';
  renderFeed(more);
}
const loadFeed = more => mode === 'dm' ? fetchDM(more) : fetchShorts(more);
async function fetchShorts(more) {
  if (!CFG.yt) { renderFeed(false); return; }
  if (loading) return; loading = true; $('rStatus').textContent = more ? '' : 'Chargement…';
  const t = THEMES.find(x => x[0] === theme) || THEMES[0];
  let q = search || t[2] || THEMES[1 + Math.floor(Math.random() * (THEMES.length - 1))][2];
  const day = new Date().toDateString(); const key = 'nd_yt_' + (search ? 's:' + search : theme) + '_' + (more ? nextToken : '0');
  let j = null;
  try { const c = JSON.parse(store.get(key) || 'null'); if (c && c.day === day && theme !== 'mix') j = c.j; } catch (e) {}
  if (!j) {
    const u = new URL('https://www.googleapis.com/youtube/v3/search');
    Object.entries({part: 'snippet', type: 'video', videoDuration: 'short', videoEmbeddable: 'true', maxResults: '25', regionCode: 'FR', relevanceLanguage: 'fr', safeSearch: 'moderate', q: q + ' #shorts', key: CFG.yt}).forEach(([k, v]) => u.searchParams.set(k, v));
    if (more && nextToken) u.searchParams.set('pageToken', nextToken);
    try { const r = await fetch(u); j = await r.json(); if (j.error) throw new Error(j.error.message); store.set(key, JSON.stringify({day, j})); }
    catch (e) { loading = false; $('rStatus').textContent = 'YouTube : ' + (e.message || 'erreur') + (/quota/i.test(e.message || '') ? ' (limite du jour atteinte, réessaie demain)' : ''); return; }
  }
  nextToken = j.nextPageToken || null;
  const items = (j.items || []).map(x => ({src: 'yt', vid: x.id?.videoId, title: x.snippet?.title || '', channel: x.snippet?.channelTitle || ''})).filter(x => x.vid && !seenIds.has(x.vid));
  if (theme === 'mix') items.sort(() => Math.random() - .5);
  items.forEach(x => seenIds.add(x.vid));
  feed = more ? feed.concat(items) : items; loading = false; $('rStatus').textContent = feed.length ? '' : 'Aucune vidéo trouvée.';
  renderFeed(more);
}

/* ---------- partagées ---------- */
function sharedList() {
  const S = ND.S;
  return S.notes.filter(n => n.kind === 'share' || (!n.kind && /https?:\/\/\S*(youtu|tiktok|instagram)/.test(n.text || '')))
    .map(n => { const info = n.kind === 'share' ? {src: n.src, vid: n.vid, url: n.url, title: n.title, thumb: n.thumb} : parseLink(n.text); return info && {...info, note: n.id, by: n.by, at: n.at}; })
    .filter(Boolean).sort((a, b) => b.at - a.at);
}
const reactKey = (note, who) => 'vreact/' + note + '_' + who;
function reactsOf(note) { const out = {}; for (const [p, d] of ND.docs) if (p.startsWith('vreact/' + note + '_')) out[p.split('_').pop()] = d.emoji; return out; }
function seenBy(note, who) { return ND.docs.has('vseen/' + note + '_' + who); }
function unseenCount() { const me = ND.uid; return me ? sharedList().filter(v => v.by !== me && !seenBy(v.note, me)).length : 0; }
async function share(info, extraTitle) {
  info = await resolveTikTok(info);
  const id = rid();
  const ok = await ND.save('notes/' + id, {id, by: ND.uid, kind: 'share', src: info.src, vid: info.vid || null, url: info.url || openUrl(info), title: (extraTitle || info.title || '').slice(0, 140), thumb: info.thumb || null, text: '🎬 t’a envoyé une vidéo', at: Date.now()});
  return ok;
}

/* ---------- rendu ---------- */
function slideHtml(it, i) {
  const th = thumbOf(it); const me = ND.uid;
  const canPlay = (it.src === 'yt' || it.src === 'tt' || it.src === 'dm') && it.vid;
  let side = '';
  if (mode !== 'ours') side = `<button type="button" data-act="send" data-i="${i}" aria-label="Envoyer à mon cœur"><span>💌</span>Envoyer</button>`;
  else {
    const rs = reactsOf(it.note); const mine = rs[me];
    side = REACTS.map(e => `<button type="button" data-act="react" data-e="${e}" data-i="${i}" class="${mine === e ? 'on' : ''}" aria-label="Réagir ${e}"><span>${e}</span></button>`).join('');
  }
  side += `<a href="${esc(openUrl(it))}" target="_blank" rel="noopener" aria-label="Ouvrir dans l’appli d’origine"><span>↗</span>Ouvrir</a>`;
  let meta = '';
  if (mode !== 'ours') meta = `<b>${esc(it.title)}</b><small>${esc(it.channel)}</small>`;
  else {
    const rs = reactsOf(it.note); const other = Object.entries(rs).filter(([p]) => p !== me).map(([p, e]) => esc(ND.realName(p)) + ' ' + esc(e)).join(' · ');
    meta = `<b>${esc(it.by === me ? 'Tu as partagé' : ND.realName(it.by) + ' t’a envoyé')} · ${esc(when(it.at))}</b>${it.title ? `<small>${esc(it.title)}</small>` : ''}${other ? `<small>${other}</small>` : ''}`;
  }
  return `<div class="slide" data-i="${i}">
    <div class="frame" ${th ? `style="background-image:${it.src === 'yt' && it.vid ? `url('https://i.ytimg.com/vi/${esc(it.vid)}/oardefault.jpg'),` : ''}url('${esc(th)}')"` : ''}>${canPlay ? (it.src === 'yt' ? '<div class="tap"></div><div class="play">▶</div><div class="prog"><i></i></div>' : '<div class="play">▶</div>') : `<div class="nolink"><div style="font-size:48px">🎬</div><p>Cette vidéo ne peut pas se lire ici.</p><a class="openbtn" href="${esc(openUrl(it))}" target="_blank" rel="noopener">Ouvrir ${it.src === 'ig' ? 'dans Instagram' : it.src === 'tt' ? 'dans TikTok' : 'le lien'}</a></div>`}</div>
    <div class="side">${side}</div><div class="meta">${meta}</div></div>`;
}
function currentList() { return mode === 'foryou' ? feed : mode === 'dm' ? dmFeed : sharedList(); }
function renderFeed(keep) {
  const list = currentList(); const box = $('rFeed');
  if (!keep) { stopActive(); active = -1; }
  if (mode === 'foryou' && !CFG.yt) { box.innerHTML = `<div class="rempty"><div style="font-size:52px">🔑</div><p>Il manque la <b>clé YouTube</b> pour afficher les Shorts.<br>Demande à Claude comment l’ajouter.</p></div>`; return; }
  if (!list.length) { box.innerHTML = mode === 'ours' ? `<div class="rempty"><div style="font-size:52px">🎬</div><p>Aucune vidéo partagée pour l’instant.<br>Touche <b>＋ Lien</b> pour coller un TikTok ou un YouTube, ou envoie une vidéo depuis YouTube ou Dailymotion.</p></div>` : ''; return; }
  const existing = box.querySelectorAll('.slide').length;
  if (keep && existing && existing <= list.length) box.insertAdjacentHTML('beforeend', list.slice(existing).map((it, k) => slideHtml(it, existing + k)).join(''));
  else box.innerHTML = list.map(slideHtml).join('');
  box.querySelectorAll('.slide').forEach(s => io.observe(s));
}
function refreshSide(i) {
  const el = $('rFeed').querySelector(`.slide[data-i="${i}"]`); const it = currentList()[i]; if (!el || !it) return;
  const tmp = document.createElement('div'); tmp.innerHTML = slideHtml(it, i);
  el.querySelector('.side').replaceWith(tmp.querySelector('.side')); el.querySelector('.meta').replaceWith(tmp.querySelector('.meta'));
}

/* ---------- lecture ---------- */
function stopActive() {
  clearInterval(progTimer);
  if (player) { try { player.destroy(); } catch (e) {} player = null; }
  $('rFeed').querySelectorAll('.frame iframe, .frame .ytbox').forEach(f => f.remove());
  $('rFeed').querySelectorAll('.frame.playing').forEach(f => f.classList.remove('playing', 'paused'));
  $('rFeed').querySelectorAll('.prog i').forEach(b => b.style.width = '0');
}
async function activate(i) {
  if (i === active || !document.body.classList.contains('reeling')) return; active = i; stopActive();
  const list = currentList(); const it = list[i]; if (!it) return;
  const frame = $('rFeed').querySelector(`.slide[data-i="${i}"] .frame`); if (!frame) return;
  if (mode === 'ours' && it.by !== ND.uid && !seenBy(it.note, ND.uid)) ND.save('vseen/' + it.note + '_' + ND.uid, {at: Date.now()});
  if (mode === 'foryou' && i >= list.length - 4 && nextToken) fetchShorts(true);
  if (mode === 'dm' && i >= list.length - 4 && dmMore) fetchDM(true);
  if (!it.vid) return;
  frame.classList.add('playing');
  if (it.src === 'dm') {
    const f = document.createElement('iframe'); f.className = 'dmframe' + (it.vert ? ' vert' : '');
    f.src = `https://www.dailymotion.com/embed/video/${encodeURIComponent(it.vid)}?autoplay=1&mute=${unmuted ? 0 : 1}&queue-enable=false&queue-autoplay-next=false&sharing-enable=false&ui-start-screen-info=false`;
    f.allow = 'autoplay; fullscreen; picture-in-picture; web-share'; f.setAttribute('allowfullscreen', ''); frame.appendChild(f); $('rSound').hidden = unmuted; return;
  }
  if (it.src === 'tt') {
    const f = document.createElement('iframe'); f.src = `https://www.tiktok.com/player/v1/${encodeURIComponent(it.vid)}?autoplay=1&loop=1&music_info=0&description=0&rel=0`;
    f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.setAttribute('allowfullscreen', ''); frame.appendChild(f); return;
  }
  const box = document.createElement('div'); box.className = 'ytbox'; const inner = document.createElement('div'); box.appendChild(inner); frame.appendChild(box);
  await loadYT(); if (active !== i) return;
  player = new YT.Player(inner, {videoId: it.vid, width: '100%', height: '100%',
    playerVars: {autoplay: 1, playsinline: 1, controls: 0, loop: 1, playlist: it.vid, rel: 0, modestbranding: 1, fs: 0, disablekb: 1, iv_load_policy: 3, cc_load_policy: 0},
    events: {onReady: e => { if (unmuted) e.target.unMute(); else e.target.mute(); e.target.playVideo(); },
      onStateChange: e => frame.classList.toggle('paused', e.data === 2)}});
  clearInterval(progTimer); const bar = frame.querySelector('.prog i');
  progTimer = setInterval(() => { try { const d = player?.getDuration?.(), t = player?.getCurrentTime?.(); if (bar && d) bar.style.width = Math.min(100, t / d * 100) + '%'; } catch (e) {} }, 250);
  $('rSound').hidden = unmuted;
}
const io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting && e.intersectionRatio > .6) activate(+e.target.dataset.i); }); }, {root: null, threshold: [.6]});
$('rSound').addEventListener('click', () => { unmuted = true; $('rSound').hidden = true; try { player?.unMute(); player?.playVideo(); } catch (e) {} const f = $('rFeed').querySelector('iframe.dmframe'); if (f) f.src = f.src.replace('mute=1', 'mute=0'); });

/* ---------- interface ---------- */
$('rThemes').innerHTML = THEMES.map(([k, l]) => `<button type="button" class="rchip ${k === theme ? 'on' : ''}" data-k="${k}">${l}</button>`).join('');
$('rThemes').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; theme = b.dataset.k; search = ''; $('rSearch').value = ''; store.set('nd_theme', theme); [...$('rThemes').children].forEach(x => x.classList.toggle('on', x === b)); nextToken = null; seenIds = new Set(); $('rFeed').scrollTo(0, 0); loadFeed(false); });
$('rSearch').addEventListener('keydown', e => { if (e.key === 'Enter') { search = $('rSearch').value.trim(); [...$('rThemes').children].forEach(x => x.classList.remove('on')); nextToken = null; seenIds = new Set(); $('rFeed').scrollTo(0, 0); loadFeed(false); $('rSearch').blur(); } });
function setMode(m) {
  mode = m; $('rStatus').textContent = ''; $('rTabFy').classList.toggle('on', m === 'foryou'); $('rTabDm').classList.toggle('on', m === 'dm'); $('rTabUs').classList.toggle('on', m === 'ours');
  $('rFyBar').hidden = m === 'ours'; $('rSearchBtn').hidden = m === 'ours'; $('rAdd').hidden = m !== 'ours'; $('rFeed').scrollTo(0, 0);
  if (m === 'foryou' && !feed.length) fetchShorts(false); else if (m === 'dm' && !dmFeed.length) fetchDM(false); else renderFeed(false);
}
$('rTabFy').addEventListener('click', () => setMode('foryou'));
$('rTabDm').addEventListener('click', () => setMode('dm'));
$('rTabUs').addEventListener('click', () => setMode('ours'));
$('rFeed').addEventListener('click', async e => {
  const b = e.target.closest('button[data-act]'); if (!b) return; const it = currentList()[+b.dataset.i]; if (!it) return;
  if (b.dataset.act === 'send') { b.disabled = true; const ok = await share(it, it.title); b.innerHTML = ok ? '<span>✅</span>Envoyé' : '<span>⚠️</span>Erreur'; setTimeout(() => { b.disabled = false; b.innerHTML = '<span>💌</span>Envoyer'; }, 1800); }
  if (b.dataset.act === 'react') { const k = reactKey(it.note, ND.uid); const cur = ND.docs.get(k)?.emoji; if (cur === b.dataset.e) await ND.del(k); else await ND.save(k, {emoji: b.dataset.e, at: Date.now()}); refreshSide(+b.dataset.i); }
});
$('rAdd').addEventListener('click', () => { $('rLink').value = ''; $('rErr').textContent = ''; $('rDlg').hidden = false; setTimeout(() => $('rLink').focus(), 50); });
$('rCancel').addEventListener('click', () => $('rDlg').hidden = true);
$('rPaste').addEventListener('click', async () => { try { $('rLink').value = await navigator.clipboard.readText(); } catch (e) { $('rErr').textContent = 'Appui long dans la case, puis « Coller ».'; } });
$('rSend').addEventListener('click', async () => {
  const info = parseLink($('rLink').value); if (!info) { $('rErr').textContent = 'Colle un lien qui commence par https://'; return; }
  $('rSend').disabled = true; const ok = await share(info); $('rSend').disabled = false;
  if (ok) { $('rDlg').hidden = true; renderFeed(false); } else $('rErr').textContent = 'Envoi impossible.';
});

$('rFeed').addEventListener('click', e => {
  const tap = e.target.closest('.tap'); if (!tap) return;
  const slide = tap.closest('.slide'); const i = +slide.dataset.i; const now = Date.now();
  if (now - lastTap < 300) {
    clearTimeout(tapTimer); lastTap = 0;
    const h = document.createElement('div'); h.className = 'heart'; h.textContent = '❤️';
    const r = slide.getBoundingClientRect(); h.style.left = (e.clientX - r.left) + 'px'; h.style.top = (e.clientY - r.top) + 'px';
    slide.appendChild(h); setTimeout(() => h.remove(), 900);
    const it = currentList()[i];
    if (mode === 'ours' && it) { const k = reactKey(it.note, ND.uid); if (ND.docs.get(k)?.emoji !== '❤️') ND.save(k, {emoji: '❤️', at: Date.now()}).then(() => refreshSide(i)); }
    return;
  }
  lastTap = now;
  if (!unmuted) { unmuted = true; $('rSound').hidden = true; try { player?.unMute(); player?.playVideo(); } catch (err) {} return; }
  tapTimer = setTimeout(() => {
    try { if (player?.getPlayerState?.() === 1) player.pauseVideo(); else player?.playVideo(); } catch (err) {}
  }, 300);
});
$('rSearchBtn').addEventListener('click', () => { if (mode === 'ours') setMode('foryou'); const s = $('rSearch'); s.hidden = !s.hidden; if (!s.hidden) s.focus(); });

/* ---------- liens avec l'appli ---------- */
function onShow() { document.body.classList.add('reeling'); if (mode === 'foryou' && !feed.length) fetchShorts(false); else if (mode === 'dm' && !dmFeed.length) fetchDM(false); else if (!$('rFeed').children.length || mode === 'ours') renderFeed(false); }
function onHide() { document.body.classList.remove('reeling'); stopActive(); active = -1; }
ND.reels = {
  shown: v => v ? onShow() : onHide(),
  changed: () => { const b = $('rBadge'); const n = unseenCount(); b.textContent = n > 9 ? '9+' : n; b.hidden = !n; if (mode === 'ours' && document.body.classList.contains('reeling') && active < 0) renderFeed(false); },
  parseLink, thumbOf
};
if (location.hash === '#reels') onShow();
ND.reels.changed();
})();
