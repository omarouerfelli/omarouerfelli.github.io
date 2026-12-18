/* Nous deux — onglet Musique : notre playlist commune (YouTube, Spotify, Deezer) */
(() => {
const $ = s => document.getElementById(s);
const ND = window.ND; if (!ND) return;
const {esc, rid, when} = ND;
const CFG = window.ND_CONFIG || {};
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };

let filter = 'all', playing = null, player = null, ytReady = null, progTimer = null, results = [], embedOpen = null;

/* ---------- liens ---------- */
function parseLink(raw) {
  const url = String(raw || '').trim().match(/https?:\/\/\S+/)?.[0]; if (!url) return null;
  const yt = url.match(/(?:youtube\.com\/(?:shorts\/|watch\?(?:.*&)?v=|embed\/|live\/)|music\.youtube\.com\/watch\?(?:.*&)?v=|youtu\.be\/)([\w-]{11})/);
  if (yt) return {src: 'yt', vid: yt[1], url};
  const sp = url.match(/open\.spotify\.com\/(?:intl-\w+\/)?(track|album|playlist|episode)\/([A-Za-z0-9]+)/);
  if (sp) return {src: 'sp', vid: sp[1] + '/' + sp[2], url};
  const dz = url.match(/deezer\.com\/(?:\w\w\/)?(track|album|playlist)\/(\d+)/);
  if (dz) return {src: 'dz', vid: dz[1] + '/' + dz[2], url};
  if (/deezer\.page\.link|link\.deezer\.com|spotify\.link/.test(url)) return {src: 'short', vid: null, url};
  return null;
}
async function fetchTitle(info) {
  try {
    if (info.src === 'yt') { const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + info.vid)); const j = await r.json(); return {title: j.title || '', artist: j.author_name || '', thumb: ''}; }
    if (info.src === 'sp') { const r = await fetch('https://open.spotify.com/oembed?url=' + encodeURIComponent(info.url)); const j = await r.json(); return {title: j.title || '', artist: '', thumb: j.thumbnail_url || ''}; }
  } catch (e) {}
  return {title: '', artist: '', thumb: ''};
}
const SRC = {yt: '▶️ YouTube', sp: '🟢 Spotify', dz: '🟣 Deezer'};
const thumbOf = s => s.src === 'yt' && s.vid ? `https://i.ytimg.com/vi/${s.vid}/mqdefault.jpg` : (typeof s.thumb === 'string' && s.thumb.startsWith('https://') ? s.thumb : '');
const openUrl = s => s.src === 'yt' && s.vid ? 'https://music.youtube.com/watch?v=' + s.vid : (String(s.url || '').startsWith('https://') ? s.url : '#');
const cleanTitle = t => String(t || '').replace(/\s*[\(\[](official|clip|vid[ée]o|audio|lyrics?|paroles|visuali[sz]er|hd|4k)[^\)\]]*[\)\]]/gi, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();

/* ---------- données ---------- */
function songs() {
  const out = [];
  for (const [p, d] of ND.docs) if (p.startsWith('songs/') && d && d.id) out.push(d);
  return out.sort((a, b) => b.at - a.at);
}
const likeKey = (song, who) => 'slike/' + song + '_' + who;
function likesOf(song) { const out = []; for (const [p] of ND.docs) if (p.startsWith('slike/' + song + '_')) out.push(p.split('_').pop()); return out; }
const heard = (song, who) => ND.docs.has('sheard/' + song + '_' + who);
function unheard() { const me = ND.uid; return me ? songs().filter(s => s.by !== me && !heard(s.id, me)).length : 0; }
function markHeard(s) { if (s && s.by !== ND.uid && !heard(s.id, ND.uid)) ND.save('sheard/' + s.id + '_' + ND.uid, {at: Date.now()}); }
function visible() {
  const me = ND.uid; const all = songs();
  if (filter === 'me') return all.filter(s => s.by === me);
  if (filter === 'you') return all.filter(s => s.by !== me);
  if (filter === 'fav') return all.filter(s => likesOf(s.id).length);
  return all;
}
async function addSong(info, meta, note) {
  const id = rid();
  return ND.save('songs/' + id, {id, by: ND.uid, src: info.src, vid: info.vid, url: info.url || openUrl(info),
    title: cleanTitle(meta.title).slice(0, 140) || 'Un son pour toi', artist: String(meta.artist || '').replace(/ - Topic$|VEVO$/, '').slice(0, 80),
    thumb: meta.thumb || null, note: String(note || '').slice(0, 200), at: Date.now()});
}

/* ---------- lecteur YouTube ---------- */
function loadYT() {
  if (ytReady) return ytReady;
  ytReady = new Promise(res => {
    if (window.YT?.Player) return res();
    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) { const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s); }
    const t = setInterval(() => { if (window.YT?.Player) { clearInterval(t); res(); } }, 150);
  });
  return ytReady;
}
async function play(s) {
  if (!s) return;
  markHeard(s);
  if (s.src !== 'yt') { closeEmbed(); embedOpen = s.id; render(); return; }
  startYT(s, 0);
}
async function startYT(s, start) {
  closeEmbed(); playing = s; renderBar(); render(); renderLive();
  await loadYT(); if (playing !== s) return;
  if (player && player.loadVideoById) { player.loadVideoById({videoId: s.vid, startSeconds: start || 0}); return; }
  const box = $('muYt'); box.innerHTML = '<div id="muYtIn"></div>';
  player = new YT.Player('muYtIn', {videoId: s.vid, width: '200', height: '200',
    playerVars: {autoplay: 1, playsinline: 1, controls: 0, rel: 0, modestbranding: 1, iv_load_policy: 3, start: Math.floor(start || 0)},
    events: {onReady: e => e.target.playVideo(), onStateChange: onState,
      onError: () => { $('muNow').textContent = 'Lecture impossible ici'; setTimeout(() => next(1), 1500); }}});
  clearInterval(progTimer);
  progTimer = setInterval(() => { try { const d = player?.getDuration?.(), t = player?.getCurrentTime?.(); $('muProg').style.width = d ? Math.min(100, t / d * 100) + '%' : '0'; } catch (e) {} }, 500);
}
function onState(e) {
  const L = listenNow();
  if (e.data === 0) { if (!(joined && L && L.by !== ND.uid && L.id === playing?.id)) next(1); }
  if (e.data === 1 && pendingPause) { pendingPause = false; try { player.pauseVideo(); } catch (err) {} }
  else if ((e.data === 1 || e.data === 2) && Date.now() > applying) { const on = e.data === 1; if (lastSent.id !== playing?.id || lastSent.playing !== on) broadcast(on); }
  renderBar(); renderLive();
}

/* ---------- écouter ensemble ---------- */
const LKEY = 'listen/now';
let joined = store.get('nd_mu_joined') !== '0', applying = 0, pendingPause = false, lastSeenAt = 0, lastSent = {}, needTap = false;
const listenNow = () => ND.docs.get(LKEY) || null;
const expectedPos = L => (L.pos || 0) + (L.playing ? (Date.now() - L.at) / 1000 : 0);
const liveFresh = L => L && !L.stop && (L.playing ? Date.now() - L.at < 6 * 36e5 : Date.now() - L.at < 30 * 6e4);
function broadcast(on, extra) {
  if (!playing || String(playing.id).startsWith('try_')) return;
  let pos = 0; try { pos = player?.getCurrentTime?.() || 0; } catch (e) {}
  const L = {by: ND.uid, id: playing.id, vid: playing.vid, title: playing.title, artist: playing.artist || '', pos, playing: on, at: Date.now(), ...extra};
  lastSent = {id: playing.id, playing: on}; lastSeenAt = L.at; ND.save(LKEY, L);
}
async function applyRemote(L) {
  if (!joined || !L || L.by === ND.uid) return;
  applying = Date.now() + 2500;
  if (L.stop) { pauseMusic(); return; }
  if (!liveFresh(L)) return;
  lastSent = {id: L.id, playing: L.playing};
  if (playing?.id !== L.id || !player?.loadVideoById) {
    const s = songs().find(x => x.id === L.id) || {id: L.id, by: L.by, src: 'yt', vid: L.vid, title: L.title, artist: L.artist};
    markHeard(s); pendingPause = !L.playing; await startYT(s, expectedPos(L));
  } else {
    try {
      const cur = player.getCurrentTime?.() || 0, want = expectedPos(L);
      if (Math.abs(cur - want) > 2) player.seekTo(want, true);
      if (L.playing) player.playVideo(); else player.pauseVideo();
    } catch (e) {}
  }
  // le navigateur peut refuser de lancer le son tout seul : on propose de toucher
  setTimeout(() => { let st = -1; try { st = player?.getPlayerState?.(); } catch (e) {} needTap = L.playing && st !== 1 && st !== 3; renderLive(); }, 2500);
}
function join() {
  joined = true; store.set('nd_mu_joined', null); needTap = false;
  const L = listenNow();
  if (L && L.by !== ND.uid && liveFresh(L)) {
    if (player?.playVideo && playing?.id === L.id) { applying = Date.now() + 2500; try { player.seekTo(expectedPos(L), true); player.playVideo(); } catch (e) {} }
    else applyRemote(L);
  }
  renderLive();
}
function leave() { joined = false; store.set('nd_mu_joined', '0'); needTap = false; renderLive(); }
setInterval(() => { // rattrape le décalage
  const L = listenNow(); if (!joined || !L || L.by === ND.uid || !L.playing || playing?.id !== L.id || Date.now() < applying || document.hidden) return;
  try { const cur = player?.getCurrentTime?.(); if (cur != null && Math.abs(cur - expectedPos(L)) > 2.5) { applying = Date.now() + 2000; player.seekTo(expectedPos(L), true); } } catch (e) {}
}, 8000);
function renderLive() {
  const el = $('muLive'); if (!el) return; const L = listenNow(); const me = ND.uid;
  let html = '';
  if (joined && (needTap || (L && liveFresh(L)))) {
    const who = L && L.by !== me ? ND.realName(L.by) : null;
    html = needTap ? `<span>🎧 ${esc(who || 'Ton cœur')} a lancé un son</span><button type="button" data-live="tap">▶ Toucher pour écouter</button>`
      : `<span>💞 Vous écoutez ensemble${L && L.title ? ' · ' + esc(L.title) : ''}</span><button type="button" class="soft" data-live="leave">Quitter</button>`;
  } else if (!joined && L && L.by !== me && L.playing && liveFresh(L)) {
    html = `<span>🎧 ${esc(ND.realName(L.by))} écoute <b>${esc(L.title)}</b></span><button type="button" data-live="join">Écouter ensemble</button>`;
  }
  el.innerHTML = html; el.hidden = !html || document.body.classList.contains('reeling');
  document.body.classList.toggle('mu-live', !el.hidden);
}
function queue() { return visible().filter(s => s.src === 'yt' && s.vid); }
function next(dir) {
  const q = queue(); if (!q.length) return;
  let i = q.findIndex(s => s.id === playing?.id);
  if ($('muShuffle').classList.contains('on') && q.length > 1) { let j; do { j = Math.floor(Math.random() * q.length); } while (j === i); i = j; }
  else i = (i + dir + q.length) % q.length;
  play(q[i]);
}
function toggle() { try { if (player?.getPlayerState?.() === 1) player.pauseVideo(); else player?.playVideo(); } catch (e) {} setTimeout(renderBar, 150); }
function pauseMusic() { try { if (player?.getPlayerState?.() === 1) player.pauseVideo(); } catch (e) {} renderBar(); }
function stopMusic() { if (joined && playing && Date.now() > applying) broadcast(false, {stop: true}); try { player?.stopVideo(); } catch (e) {} playing = null; renderBar(); render(); }
function closeEmbed() { embedOpen = null; }
function renderBar() {
  const bar = $('muBar'); bar.hidden = !playing; document.body.classList.toggle('mu-on', !!playing && !document.body.classList.contains('reeling'));
  if (!playing) return;
  $('muNow').innerHTML = `<b>${esc(playing.title)}</b><small>${esc(playing.artist || (playing.by === ND.uid ? 'Ajouté par toi' : 'De ' + ND.realName(playing.by)))}</small>`;
  $('muThumb').src = thumbOf(playing);
  let st = -1; try { st = player?.getPlayerState?.(); } catch (e) {}
  $('muPlay').textContent = st === 1 || st === 3 ? '⏸' : '▶';
}

/* ---------- rendu ---------- */
function songHtml(s) {
  const me = ND.uid; const lk = likesOf(s.id); const mine = lk.includes(me); const th = thumbOf(s);
  const isNew = s.by !== me && !heard(s.id, me); const on = playing?.id === s.id;
  const who = s.by === me ? 'Toi' : ND.realName(s.by);
  let embed = '';
  if (embedOpen === s.id) {
    if (s.src === 'sp') embed = `<iframe class="muemb" src="https://open.spotify.com/embed/${esc(s.vid)}?utm_source=generator" height="152" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>`;
    if (s.src === 'dz') embed = `<iframe class="muemb" src="https://widget.deezer.com/widget/auto/${esc(s.vid)}?autoplay=true" height="152" allow="encrypted-media; clipboard-write" loading="lazy"></iframe>`;
    if (s.src === 'short') embed = `<p class="mute" style="margin:8px 0 0">Ce lien raccourci ne peut pas se lire ici. <a href="${esc(openUrl(s))}" target="_blank" rel="noopener">Ouvrir le lien ↗</a></p>`;
  }
  return `<div class="song ${on ? 'on' : ''}" data-id="${esc(s.id)}">
    <button class="cover" type="button" data-act="play" aria-label="Écouter ${esc(s.title)}">${th ? `<img src="${esc(th)}" alt="" loading="lazy">` : '<span>🎵</span>'}<i>${on ? '🔊' : '▶'}</i></button>
    <div class="info"><b>${isNew ? '<em class="new">Nouveau</em> ' : ''}${esc(s.title)}</b>
      <small>${s.artist ? esc(s.artist) + ' · ' : ''}${SRC[s.src] || '🔗'} · ${esc(who)}, ${esc(when(s.at))}</small>
      ${s.note ? `<p class="mot">💌 « ${esc(s.note)} »</p>` : ''}
      ${lk.length ? `<small class="lk">${lk.map(p => p === me ? 'Toi' : esc(ND.realName(p))).join(' et ')} ${lk.length > 1 ? 'adorez' : (mine ? 'adores' : 'adore')} ❤️</small>` : ''}
      ${embed}</div>
    <div class="acts"><button type="button" class="mulike ${mine ? 'on' : ''}" data-act="like" aria-label="J’adore">${mine ? '❤️' : '🤍'}</button>
      <a href="${esc(openUrl(s))}" target="_blank" rel="noopener" aria-label="Ouvrir dans l’appli">↗</a>
      ${s.by === me ? '<button type="button" class="x" data-act="del" aria-label="Retirer">×</button>' : ''}</div></div>`;
}
function render() {
  if (!$('muList')) return;
  const me = ND.uid; const all = songs();
  const counts = {all: all.length, me: all.filter(s => s.by === me).length, you: all.filter(s => s.by !== me).length, fav: all.filter(s => likesOf(s.id).length).length};
  const other = (() => { for (const [p, d] of ND.docs) if (p.startsWith('people/') && p.split('/')[1] !== me) return d.nick; return 'Ton cœur'; })();
  $('muTabs').innerHTML = [['all', '🎶 Tout'], ['you', '💞 De ' + other], ['me', '🙋 De moi'], ['fav', '❤️ Coups de cœur']]
    .map(([k, l]) => `<button class="tab ${k === filter ? 'on' : ''}" type="button" data-f="${k}">${esc(l)}${counts[k] ? ' · ' + counts[k] : ''}</button>`).join('');
  const list = visible();
  $('muList').innerHTML = list.length ? list.map(songHtml).join('') : `<p class="empty" style="text-align:center;padding:18px 0">${filter === 'all' ? '🎧 Votre playlist est vide.<br>Cherche un son ou colle un lien pour commencer.' : 'Rien ici pour l’instant.'}</p>`;
  $('muPlayAll').hidden = !queue().length;
  // son du jour : le dernier son reçu de l'autre
  const last = all.find(s => s.by !== me);
  const sotd = $('muSotd');
  if (last && Date.now() - last.at < 3 * 864e5) { sotd.hidden = false; sotd.innerHTML = `<small>${esc(ND.realName(last.by))} t’a envoyé</small><b>${esc(last.title)}</b>${last.note ? `<span>« ${esc(last.note)} »</span>` : ''}<button type="button" data-id="${esc(last.id)}">▶ Écouter</button>`; }
  else sotd.hidden = true;
}
function renderResults() {
  $('muRes').innerHTML = results.map((r, i) => `<div class="res"><img src="https://i.ytimg.com/vi/${esc(r.vid)}/default.jpg" alt=""><div class="info"><b>${esc(r.title)}</b><small>${esc(r.artist)}</small></div><button type="button" class="soft" data-try="${i}" aria-label="Écouter un extrait">▶</button><button type="button" data-add="${i}">＋</button></div>`).join('');
}

/* ---------- recherche YouTube ---------- */
async function searchYT(q) {
  if (!CFG.yt) { $('muErr').textContent = 'Il manque la clé YouTube dans config.js.'; return; }
  $('muErr').textContent = 'Recherche…'; $('muRes').innerHTML = '';
  const day = new Date().toDateString(); const key = 'nd_mu_' + q.toLowerCase(); let j = null;
  try { const c = JSON.parse(store.get(key) || 'null'); if (c && c.day === day) j = c.j; } catch (e) {}
  if (!j) {
    const u = new URL('https://www.googleapis.com/youtube/v3/search');
    Object.entries({part: 'snippet', type: 'video', videoCategoryId: '10', videoEmbeddable: 'true', maxResults: '10', regionCode: 'FR', q, key: CFG.yt}).forEach(([k, v]) => u.searchParams.set(k, v));
    try { const r = await fetch(u); j = await r.json(); if (j.error) throw new Error(j.error.message); store.set(key, JSON.stringify({day, j})); }
    catch (e) { $('muErr').textContent = 'YouTube : ' + (e.message || 'erreur') + (/quota/i.test(e.message || '') ? ' (limite du jour atteinte, colle plutôt un lien)' : ''); return; }
  }
  results = (j.items || []).map(x => ({src: 'yt', vid: x.id?.videoId, title: cleanTitle(x.snippet?.title), artist: String(x.snippet?.channelTitle || '').replace(/ - Topic$|VEVO$/, '')})).filter(x => x.vid);
  $('muErr').textContent = results.length ? '' : 'Aucun résultat.';
  renderResults();
}

/* ---------- fenêtre d'ajout ---------- */
let pending = null;
function openAdd() { pending = null; results = []; ['muQ', 'muNote'].forEach(k => $(k).value = ''); $('muErr').textContent = ''; $('muRes').innerHTML = ''; $('muPick').hidden = true; $('muDlg').hidden = false; setTimeout(() => $('muQ').focus(), 50); }
function pick(info, meta) { pending = {info, meta}; $('muPick').hidden = false; $('muPickT').textContent = (meta.title || 'Ce son') + (meta.artist ? ' — ' + meta.artist : ''); $('muNote').focus(); }
async function handleInput() {
  const v = $('muQ').value.trim(); if (!v) return;
  const info = parseLink(v);
  if (/https?:\/\//.test(v)) {
    if (!info) { $('muErr').textContent = 'Lien non reconnu. Colle un lien YouTube, Spotify ou Deezer.'; return; }
    $('muErr').textContent = 'Lecture du lien…'; const meta = await fetchTitle(info); $('muErr').textContent = '';
    if (!meta.title && info.src !== 'yt') meta.title = info.src === 'dz' ? 'Son Deezer' : info.src === 'sp' ? 'Son Spotify' : 'Un son pour toi';
    results = []; $('muRes').innerHTML = ''; pick(info, meta); return;
  }
  searchYT(v);
}

/* ---------- interface ---------- */
$('muAdd').addEventListener('click', openAdd);
$('muCancel').addEventListener('click', () => { $('muDlg').hidden = true; });
$('muGo').addEventListener('click', handleInput);
$('muQ').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); handleInput(); $('muQ').blur(); } });
$('muPaste').addEventListener('click', async () => { try { $('muQ').value = await navigator.clipboard.readText(); handleInput(); } catch (e) { $('muErr').textContent = 'Appui long dans la case, puis « Coller ».'; } });
$('muRes').addEventListener('click', e => {
  const a = e.target.closest('[data-add]'), t = e.target.closest('[data-try]');
  if (a) { const r = results[+a.dataset.add]; pick(r, {title: r.title, artist: r.artist}); }
  if (t) { const r = results[+t.dataset.try]; play({id: 'try_' + r.vid, by: ND.uid, ...r}); }
});
$('muSave').addEventListener('click', async () => {
  if (!pending) return; $('muSave').disabled = true;
  const ok = await addSong(pending.info, pending.meta, $('muNote').value.trim()); $('muSave').disabled = false;
  if (ok) { $('muDlg').hidden = true; filter = 'all'; render(); } else $('muErr').textContent = 'Ajout impossible.';
});
$('muTabs').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; filter = b.dataset.f; render(); });
$('muList').addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const id = b.closest('.song').dataset.id; const s = songs().find(x => x.id === id); if (!s) return;
  if (b.dataset.act === 'play') { if (s.src === 'yt') { if (playing?.id === s.id) toggle(); else play(s); } else { if (embedOpen === s.id) { closeEmbed(); render(); } else play(s); } }
  if (b.dataset.act === 'like') { const k = likeKey(s.id, ND.uid); if (ND.docs.has(k)) await ND.del(k); else await ND.save(k, {at: Date.now()}); markHeard(s); }
  if (b.dataset.act === 'del' && confirm('Retirer « ' + s.title + ' » de la playlist ?')) { if (playing?.id === s.id) stopMusic(); await ND.del('songs/' + s.id); }
});
$('muSotd').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) play(songs().find(x => x.id === b.dataset.id)); });
$('muPlayAll').addEventListener('click', () => { const q = queue(); if (q.length) play($('muShuffle').classList.contains('on') ? q[Math.floor(Math.random() * q.length)] : q[0]); });
$('muShuffle').addEventListener('click', () => { const b = $('muShuffle'); b.classList.toggle('on'); store.set('nd_mu_shuffle', b.classList.contains('on') ? '1' : null); });
if (store.get('nd_mu_shuffle')) $('muShuffle').classList.add('on');
$('muPlay').addEventListener('click', toggle);
$('muNext').addEventListener('click', () => next(1));
$('muPrev').addEventListener('click', () => next(-1));
$('muClose').addEventListener('click', stopMusic);
$('muNow').addEventListener('click', () => { location.hash = '#musique'; });
$('muLive').addEventListener('click', e => { const b = e.target.closest('[data-live]'); if (!b) return; if (b.dataset.live === 'leave') leave(); else join(); });

/* ---------- liens avec l'appli ---------- */
ND.music = {
  shown: v => { if (v) render(); },
  reels: v => { if (v) pauseMusic(); renderBar(); renderLive(); },
  changed: () => { const L = listenNow(); if (L && L.at !== lastSeenAt) { lastSeenAt = L.at; applyRemote(L); } renderLive(); const b = $('muBadge'); const n = unheard(); b.textContent = n > 9 ? '9+' : n; b.hidden = !n; if (location.hash === '#musique') render(); }
};
render(); ND.music.changed();
})();
