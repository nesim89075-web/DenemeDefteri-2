'use strict';
const APP_V = '1.0.0';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const ACCENTS = ['#6c8cff', '#3ecf8e', '#ff8a5c', '#c77dff', '#f2c14e'];
const S = { cats: [], books: [], trials: [], prefs: { theme: 'dark', font: 100, accent: ACCENTS[0], sortBy: 'date', sortDir: 'desc' },
  view: 'home', bookId: null, fCat: 'all', st: { cat: 'all', book: 'all' }, cal: { y: 0, m: 0, sel: null } };

/* ---------- yardımcılar ---------- */
const calcNet = (c, w) => Math.round((c - w / 4) * 100) / 100;
const fmt = n => (Math.round(n * 100) / 100).toLocaleString('tr-TR', { maximumFractionDigits: 2 });
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const fmtDate = s => s.split('-').reverse().join('.');
const sortedTr = a => [...a].sort((x, y) => x.date.localeCompare(y.date) || x.id - y.id);
const sum = a => a.reduce((p, c) => p + c, 0);
const catName = id => (S.cats.find(c => c.id === id) || { name: '?' }).name;
const bookOf = id => S.books.find(b => b.id === id);
const trialsOf = id => S.trials.filter(t => t.bookId === id);

function stats(list) {
  const t = sortedTr(list), n = t.length;
  if (!n) return { n: 0 };
  const nets = t.map(x => x.net), l5 = nets.slice(-5), p5 = nets.slice(-10, -5);
  return { n, t, avg: sum(nets) / n, max: Math.max(...nets), min: Math.min(...nets),
    c: sum(t.map(x => x.correct)), w: sum(t.map(x => x.wrong)), e: sum(t.map(x => x.empty)),
    l5: sum(l5) / l5.length, p5: p5.length ? sum(p5) / p5.length : null };
}
function diffHtml(a, b) {
  if (b == null) return '<span class="mut small">Karşılaştırma için en az 6 deneme gerekir</span>';
  const d = a - b;
  if (Math.abs(d) < 0.005) return '<span class="mut">Değişim yok</span>';
  return d > 0 ? `<span class="up">▲ +${fmt(d)} net artış</span>` : `<span class="down">▼ ${fmt(d)} net düşüş</span>`;
}
function chart(list) {
  const t = sortedTr(list).slice(-12);
  if (!t.length) return '<div class="empty"><p>Grafik için henüz deneme yok.</p></div>';
  const W = 320, H = 150, pl = 28, pr = 10, pt = 14, pb = 22, v = t.map(x => x.net);
  const lo = Math.min(0, ...v); let hi = Math.max(...v); if (hi === lo) hi = lo + 1;
  const X = i => t.length === 1 ? W / 2 : pl + i * (W - pl - pr) / (t.length - 1);
  const Y = y => pt + (hi - y) * (H - pt - pb) / (hi - lo);
  let g = '';
  [lo, (lo + hi) / 2, hi].forEach(y => g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(y)}" y2="${Y(y)}" stroke="var(--bd)"/><text x="${pl - 4}" y="${Y(y) + 3}" text-anchor="end">${fmt(y)}</text>`);
  const pts = t.map((x, i) => `${X(i)},${Y(x.net)}`).join(' ');
  g += `<polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/>`;
  t.forEach((x, i) => {
    g += `<circle cx="${X(i)}" cy="${Y(x.net)}" r="3.5" fill="var(--accent)"/><text x="${X(i)}" y="${Y(x.net) - 7}" text-anchor="middle" style="fill:var(--tx)">${fmt(x.net)}</text>`;
    if (i % 2 === 0 || t.length < 6) g += `<text x="${X(i)}" y="${H - 6}" text-anchor="middle">${x.date.slice(8)}.${x.date.slice(5, 7)}</text>`;
  });
  return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Son ${t.length} denemenin net grafiği">${g}</svg>`;
}
function records(list) {
  const s = stats(list); if (!s.n) return '';
  const best = s.t.reduce((a, b) => b.net > a.net ? b : a);
  const topC = s.t.reduce((a, b) => b.correct > a.correct ? b : a);
  const days = [...new Set(s.t.map(x => x.date))].sort();
  let streak = 1, cur = 1;
  for (let i = 1; i < days.length; i++) {
    cur = (new Date(days[i]) - new Date(days[i - 1])) / 864e5 === 1 ? cur + 1 : 1; streak = Math.max(streak, cur);
  }
  const lbl = t => `${esc((bookOf(t.bookId) || { name: '?' }).name)} · Deneme ${t.no} · ${fmtDate(t.date)}`;
  return `<div class="card"><h2>Kişisel rekorlar</h2>
  <p>🏆 En iyi deneme: <b>${fmt(best.net)} net</b><br><span class="mut small">${lbl(best)}</span></p>
  <p>🎯 En yüksek doğru: <b>${topC.correct}</b><br><span class="mut small">${lbl(topC)}</span></p>
  <p style="margin:0">🔥 En uzun üst üste gün serisi: <b>${streak}</b> · Deneme çözülen gün: <b>${days.length}</b></p></div>`;
}
const tagsHtml = t => (t.tags || []).map(x => `<span class="tag">${esc(x)}</span>`).join('');
function trialRow(t, showBook, editable) {
  const b = bookOf(t.bookId);
  return `<div class="card"><div class="item" ${showBook ? `data-act="openBook" data-id="${t.bookId}"` : ''}>
  <div><b>${showBook ? esc(b ? b.name : '?') + ' · ' : ''}Deneme ${t.no}</b><div class="mut small">${fmtDate(t.date)}${t.duration != null ? ' · ' + t.duration + ' dk' : ''} · D ${t.correct} / Y ${t.wrong} / B ${t.empty}</div>${tagsHtml(t)}
  ${t.note ? `<div class="small" style="margin-top:6px">${esc(t.note)}</div>` : ''}</div><div class="net">${fmt(t.net)}</div></div>
  ${editable ? `<div class="row" style="margin-top:10px"><button class="btn sm" data-act="editTrial" data-id="${t.id}">Düzenle</button><button class="btn sm" data-act="delTrial" data-id="${t.id}">Sil</button></div>` : ''}</div>`;
}
let tt;
function toast(msg, action) {
  const el = $('#toast'); el.textContent = msg; el.hidden = false; el.onclick = action || null; el.style.cursor = action ? 'pointer' : '';
  clearTimeout(tt); tt = setTimeout(() => el.hidden = true, action ? 8000 : 2600);
}
const dlg = $('#dlg');
const modal = h => { dlg.innerHTML = h; if (!dlg.open) dlg.showModal(); };
function ask(title, msg, ok = 'Sil') {
  return new Promise(r => {
    modal(`<h3>${esc(title)}</h3><p class="mut">${msg}</p><div class="row"><button class="btn" data-x="0">Vazgeç</button><button class="btn bad" data-x="1">${ok}</button></div>`);
    dlg.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { r(b.dataset.x === '1'); dlg.close(); });
    dlg.addEventListener('close', () => r(false), { once: true });
  });
}

/* ---------- veri ---------- */
async function load() {
  [S.cats, S.books, S.trials] = await Promise.all([DB.getAll('categories'), DB.getAll('books'), DB.getAll('trials')]);
  const p = await DB.get('settings', 'prefs'); if (p) Object.assign(S.prefs, p.value);
  if (S.st.book !== 'all' && !bookOf(+S.st.book)) S.st.book = 'all';
  if (S.st.cat !== 'all' && !S.cats.some(c => c.id === +S.st.cat)) S.st.cat = 'all';
  if (S.fCat !== 'all' && !S.cats.some(c => c.id === +S.fCat)) S.fCat = 'all';
}
const savePrefs = () => DB.put('settings', { key: 'prefs', value: S.prefs });
function applyPrefs() {
  const r = document.documentElement, t = S.prefs.theme;
  r.dataset.theme = t === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t;
  r.style.setProperty('--accent', S.prefs.accent); r.style.fontSize = S.prefs.font + '%';
  document.querySelector('meta[name=theme-color]').content = r.dataset.theme === 'dark' ? '#0f1117' : '#f4f6fb';
}
function sortedBooks() {
  const { sortBy, sortDir } = S.prefs, k = sortDir === 'asc' ? 1 : -1;
  return S.books.filter(b => S.fCat === 'all' || b.categoryId === +S.fCat)
    .sort((a, b) => k * (sortBy === 'name' ? a.name.localeCompare(b.name, 'tr') : (a.created || 0) - (b.created || 0) || a.id - b.id));
}

/* ---------- görünümler ---------- */
function home() {
  const s = stats(S.trials);
  if (!S.books.length) return `<h1>Deneme Takip</h1><div class="card empty"><p>Henüz kitap yok. İlk kitabını ekleyerek başla.</p><button class="btn pri" data-act="addBook">Kitap ekle</button></div>`;
  const rec = sortedTr(S.trials).slice(-5).reverse();
  return `<h1>Deneme Takip</h1>
  <div class="grid"><div class="stat"><b>${S.books.length}</b><span>Kitap</span></div><div class="stat"><b>${s.n}</b><span>Deneme</span></div><div class="stat"><b>${s.n ? fmt(s.avg) : '-'}</b><span>Ortalama net</span></div></div>
  ${s.n ? `<div class="card"><h2>Son 5 deneme</h2><div class="row sb"><b style="font-size:1.4rem">${fmt(s.l5)}</b>${diffHtml(s.l5, s.p5)}</div></div>` : ''}
  <button class="btn pri" style="width:100%;margin-bottom:14px" data-act="addTrial">+ Deneme ekle</button>
  <h2>Son denemeler</h2>${rec.length ? rec.map(t => trialRow(t, true, false)).join('') : '<div class="card empty"><p>Henüz deneme eklenmedi.</p></div>'}`;
}
function books() {
  const { sortBy, sortDir } = S.prefs, bs = sortedBooks();
  return `<div class="row sb"><h1>Kitaplar</h1><button class="btn pri" data-act="addBook">+ Kitap</button></div>
  <div class="chips"><button class="chip ${S.fCat === 'all' ? 'on' : ''}" data-act="fcat" data-val="all">Tümü</button>${S.cats.map(c => `<button class="chip ${S.fCat == c.id ? 'on' : ''}" data-act="fcat" data-val="${c.id}">${esc(c.name)}</button>`).join('')}</div>
  <div class="row" style="margin-bottom:12px"><select data-bind="sortBy" style="flex:1;margin:0"><option value="date" ${sortBy === 'date' ? 'selected' : ''}>Eklenme tarihine göre</option><option value="name" ${sortBy === 'name' ? 'selected' : ''}>Ada göre</option></select>
  <button class="btn" data-act="sortDir">${sortDir === 'asc' ? '↑ Artan' : '↓ Azalan'}</button></div>
  ${bs.length ? bs.map(b => { const s = stats(trialsOf(b.id)); return `<div class="card"><div class="item" data-act="openBook" data-id="${b.id}"><div><b>${esc(b.name)}</b><div class="mut small">${esc(b.publisher || 'Yayınevi yok')} · <span class="tag" style="margin:0">${esc(catName(b.categoryId))}</span></div><div class="small" style="margin-top:6px">${s.n} deneme${s.n ? ' · ort. ' + fmt(s.avg) + ' net' : ''}</div></div></div>
  <div class="row" style="margin-top:10px"><button class="btn sm" data-act="editBook" data-id="${b.id}">Düzenle</button><button class="btn sm" data-act="delBook" data-id="${b.id}">Sil</button></div></div>`; }).join('')
    : `<div class="card empty"><p>${S.books.length ? 'Bu kategoride kitap yok.' : 'Henüz kitap eklemedin.'}</p><button class="btn pri" data-act="addBook">Kitap ekle</button></div>`}`;
}
function bookView() {
  const b = bookOf(S.bookId); if (!b) { S.view = 'books'; return books(); }
  const tr = trialsOf(b.id), s = stats(tr), list = sortedTr(tr).reverse();
  return `<button class="btn sm" data-act="go" data-v="books">← Kitaplar</button><h1 style="margin-top:12px">${esc(b.name)}</h1>
  <p class="mut" style="margin-top:-8px">${esc(b.publisher || 'Yayınevi yok')} · ${esc(catName(b.categoryId))}</p>
  ${s.n ? `<div class="grid"><div class="stat"><b>${s.n}</b><span>Deneme</span></div><div class="stat"><b>${fmt(s.avg)}</b><span>Ort. net</span></div><div class="stat"><b>${fmt(s.max)}</b><span>En yüksek</span></div></div><div class="card"><h2>Net grafiği</h2>${chart(tr)}</div>` : ''}
  <button class="btn pri" style="width:100%;margin-bottom:14px" data-act="addTrial" data-id="${b.id}">+ Deneme ekle</button>
  ${list.length ? list.map(t => trialRow(t, false, true)).join('') : '<div class="card empty"><p>Bu kitapta henüz deneme yok.</p></div>'}`;
}
function statsView() {
  const fb = S.st.cat === 'all' ? S.books : S.books.filter(b => b.categoryId === +S.st.cat);
  const ids = new Set((S.st.book === 'all' ? fb : fb.filter(b => b.id === +S.st.book)).map(b => b.id));
  const list = S.trials.filter(t => ids.has(t.bookId)), s = stats(list);
  const sel = `<div class="g2"><label>Kategori<select data-bind="stCat"><option value="all">Tümü</option>${S.cats.map(c => `<option value="${c.id}" ${S.st.cat == c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
  <label>Kitap<select data-bind="stBook"><option value="all">Tümü</option>${fb.map(b => `<option value="${b.id}" ${S.st.book == b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select></label></div>`;
  if (!s.n) return `<h1>İstatistikler</h1>${sel}<div class="card empty"><p>Bu seçim için henüz deneme verisi yok.</p></div>`;
  const catRows = S.cats.map(c => { const bk = S.books.filter(b => b.categoryId === c.id), cs = stats(S.trials.filter(t => bk.some(b => b.id === t.bookId)));
    return `<tr><td>${esc(c.name)}</td><td>${bk.length}</td><td>${cs.n}</td><td>${cs.n ? fmt(cs.avg) : '-'}</td><td>${cs.n ? fmt(cs.max) : '-'}</td></tr>`; }).join('');
  return `<h1>İstatistikler</h1>${sel}
  <div class="grid"><div class="stat"><b>${ids.size}</b><span>Kitap</span></div><div class="stat"><b>${s.n}</b><span>Deneme</span></div><div class="stat"><b>${fmt(s.avg)}</b><span>Ort. net</span></div>
  <div class="stat"><b>${fmt(s.max)}</b><span>En yüksek</span></div><div class="stat"><b>${fmt(s.min)}</b><span>En düşük</span></div></div>
  <div class="grid"><div class="stat"><b class="ok">${s.c}</b><span>Doğru</span></div><div class="stat"><b class="bad">${s.w}</b><span>Yanlış</span></div><div class="stat"><b>${s.e}</b><span>Boş</span></div></div>
  <div class="card"><h2>Son 5 deneme ortalaması</h2><div class="row sb"><b style="font-size:1.4rem">${fmt(s.l5)}</b>${diffHtml(s.l5, s.p5)}</div>${s.p5 != null ? `<div class="mut small">Önceki 5 deneme ortalaması: ${fmt(s.p5)}</div>` : ''}</div>
  <div class="card"><h2>Son 12 denemenin neti</h2>${chart(list)}</div>
  <div class="card"><h2>Kategorilere göre</h2><table><tr><th>Kategori</th><th>Kitap</th><th>Deneme</th><th>Ort.</th><th>Max</th></tr>${catRows}</table></div>${records(list)}`;
}
function calView() {
  const { y, m, sel } = S.cal, first = new Date(y, m, 1), off = (first.getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate();
  const cnt = {}; S.trials.forEach(t => cnt[t.date] = (cnt[t.date] || 0) + 1);
  let cells = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map(d => `<div class="h">${d}</div>`).join('') + '<span></span>'.repeat(off);
  for (let d = 1; d <= dim; d++) { const k = `${y}-${pad(m + 1)}-${pad(d)}`;
    cells += `<button class="${cnt[k] ? 'has' : ''} ${k === sel ? 'sel' : ''} ${k === today() ? 'td' : ''}" data-act="calDay" data-date="${k}" aria-label="${d} ${MONTHS[m]}${cnt[k] ? ', ' + cnt[k] + ' deneme' : ''}">${d}</button>`; }
  const dayT = sel ? S.trials.filter(t => t.date === sel) : [];
  return `<h1>Takvim</h1><div class="card"><div class="row sb" style="margin-bottom:10px"><button class="btn sm" data-act="calPrev">‹</button><b>${MONTHS[m]} ${y}</b><button class="btn sm" data-act="calNext">›</button></div><div class="cal">${cells}</div></div>
  ${sel ? `<h2>${fmtDate(sel)}</h2>${dayT.length ? dayT.map(t => trialRow(t, true, false)).join('') : '<div class="card empty"><p>Bu gün deneme çözülmemiş.</p></div>'}` : '<p class="mut small">Denemelerini görmek için işaretli bir güne dokun.</p>'}
  ${records(S.trials)}`;
}
function settingsView() {
  const p = S.prefs, th = (v, l) => `<button class="chip ${p.theme === v ? 'on' : ''}" data-act="theme" data-val="${v}">${l}</button>`;
  return `<h1>Ayarlar</h1>
  <div class="card"><h2>Görünüm</h2><div class="chips" style="margin:0 0 12px">${th('dark', 'Koyu')}${th('light', 'Açık')}${th('auto', 'Otomatik')}</div>
  <label>Vurgu rengi</label><div class="row" style="margin-bottom:12px">${ACCENTS.map(c => `<button class="btn sw ${p.accent === c ? 'on' : ''}" style="background:${c}" data-act="accent" data-val="${c}" aria-label="Renk ${c}"></button>`).join('')}</div>
  <label>Yazı boyutu: %<span id="fv">${p.font}</span><input type="range" min="85" max="130" step="5" value="${p.font}" data-bind="font"></label></div>
  <div class="card"><h2>Sıralama tercihi</h2><div class="g2"><select data-bind="sortBy"><option value="date" ${p.sortBy === 'date' ? 'selected' : ''}>Eklenme tarihi</option><option value="name" ${p.sortBy === 'name' ? 'selected' : ''}>Ad</option></select>
  <select data-bind="sortDirSel"><option value="desc" ${p.sortDir === 'desc' ? 'selected' : ''}>Azalan</option><option value="asc" ${p.sortDir === 'asc' ? 'selected' : ''}>Artan</option></select></div></div>
  <div class="card"><h2>Kategoriler</h2>${S.cats.map(c => `<div class="row sb" style="margin-bottom:8px"><span>${esc(c.name)}</span><span class="row"><button class="btn sm" data-act="editCat" data-id="${c.id}">Düzenle</button><button class="btn sm" data-act="delCat" data-id="${c.id}">Sil</button></span></div>`).join('')}
  <button class="btn" data-act="addCat">+ Kategori ekle</button></div>
  <div class="card"><h2>Yedekleme</h2><p class="mut small">Veriler yalnızca bu cihazda saklanır. Düzenli olarak yedek almanı öneririz.</p>
  <div class="row"><button class="btn pri" data-act="export">Verileri dışa aktar</button><button class="btn" data-act="import">Yedekten geri yükle</button></div></div>
  <p class="mut small" style="text-align:center">Deneme Takip v${APP_V} · Veriler hiçbir yere gönderilmez</p>`;
}
const VIEWS = { home, books, book: bookView, stats: statsView, cal: calView, settings: settingsView };
function render() {
  $('#main').innerHTML = VIEWS[S.view]();
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.v === (S.view === 'book' ? 'books' : S.view)));
}
function go(v, id) { S.view = v; if (id != null) S.bookId = id; render(); scrollTo(0, 0); }

/* ---------- formlar ---------- */
const nextNo = bid => Math.max(0, ...trialsOf(bid).map(t => t.no)) + 1;
const lastTotal = bid => { const t = sortedTr(trialsOf(bid)).pop(); return t ? t.total : ''; };
function bookForm(b) {
  modal(`<h3>${b ? 'Kitabı düzenle' : 'Kitap ekle'}</h3><form id="bf" data-id="${b ? b.id : ''}">
  <label>Kitap adı<input name="name" required maxlength="80" value="${esc(b ? b.name : '')}"></label>
  <label>Yayınevi<input name="publisher" maxlength="60" value="${esc(b ? b.publisher : '')}"></label>
  <label>Kategori<select name="cat">${S.cats.map(c => `<option value="${c.id}" ${b && b.categoryId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
  <p class="err" id="er"></p><div class="row"><button type="button" class="btn" data-x="c">İptal</button><button class="btn pri">Kaydet</button></div></form>`);
}
function trialForm(t, pre) {
  if (!S.books.length) return toast('Önce bir kitap eklemelisin.');
  const bid = t ? t.bookId : (pre || S.books[0].id);
  const d = t || { no: nextNo(bid), date: today(), duration: '', total: lastTotal(bid), correct: '', wrong: '', note: '', tags: [] };
  modal(`<h3>${t ? 'Denemeyi düzenle' : 'Deneme ekle'}</h3><form id="tf" data-id="${t ? t.id : ''}">
  <label>Kitap<select name="bookId">${S.books.map(b => `<option value="${b.id}" ${b.id === bid ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select></label>
  <div class="g2"><label>Deneme no<input name="no" type="number" inputmode="numeric" min="1" required value="${d.no}"></label><label>Tarih<input name="date" type="date" required value="${d.date}"></label></div>
  <div class="g2"><label>Süre (dk)<input name="duration" type="number" inputmode="numeric" min="0" value="${d.duration ?? ''}"></label><label>Toplam soru<input name="total" type="number" inputmode="numeric" min="1" required value="${d.total}"></label></div>
  <div class="g2"><label>Doğru<input name="correct" type="number" inputmode="numeric" min="0" placeholder="0" value="${d.correct}"></label><label>Yanlış<input name="wrong" type="number" inputmode="numeric" min="0" placeholder="0" value="${d.wrong}"></label></div>
  <div class="calc"><span>Boş: <b id="ce">0</b></span><span>Net: <b id="cn">0</b></span></div>
  <label>Etiketler (virgülle ayır)<input name="tags" placeholder="zor, süreli" value="${esc((d.tags || []).join(', '))}"></label>
  <label>Not<textarea name="note" rows="3">${esc(d.note)}</textarea></label>
  <p class="err" id="er"></p><div class="row"><button type="button" class="btn" data-x="c">İptal</button><button class="btn pri">Kaydet</button></div></form>`);
  calcLive();
}
function calcLive() {
  const f = $('#tf'); if (!f) return;
  const c = +f.correct.value || 0, w = +f.wrong.value || 0, t = +f.total.value || 0, e = t - c - w;
  $('#ce').textContent = Math.max(0, e); $('#cn').textContent = fmt(calcNet(c, w));
  $('#er').textContent = e < 0 ? 'Doğru ve yanlış toplamı soru sayısını aşamaz.' : '';
}
async function saveTrial(f) {
  const id = f.dataset.id ? +f.dataset.id : null, old = id ? S.trials.find(t => t.id === id) : null;
  const o = { bookId: +f.bookId.value, no: +f.no.value, date: f.date.value, duration: f.duration.value === '' ? null : +f.duration.value, total: +f.total.value,
    correct: +(f.correct.value || 0), wrong: +(f.wrong.value || 0), note: f.note.value.trim(),
    tags: [...new Set(f.tags.value.split(',').map(s => s.trim()).filter(Boolean))], lessons: (old && old.lessons) || [], created: (old && old.created) || Date.now() };
  const err = [o.no, o.total, o.correct, o.wrong].some(n => !Number.isInteger(n)) || (o.duration != null && !(o.duration >= 0)) ? 'Sayı alanlarına tam sayı gir.'
    : o.no < 1 || o.total < 1 ? 'Deneme no ve soru sayısı en az 1 olmalı.' : o.correct < 0 || o.wrong < 0 ? 'Negatif değer girilemez.'
    : o.correct + o.wrong > o.total ? 'Doğru ve yanlış toplamı soru sayısını aşamaz.' : !o.date ? 'Tarih seç.' : '';
  if (err) return $('#er').textContent = err;
  o.empty = o.total - o.correct - o.wrong; o.net = calcNet(o.correct, o.wrong); if (id) o.id = id;
  await DB.put('trials', o); await load(); dlg.close(); render(); toast(id ? 'Deneme güncellendi' : 'Deneme eklendi');
}
async function saveBook(f) {
  const id = f.dataset.id ? +f.dataset.id : null, old = id ? bookOf(id) : null, name = f.name.value.trim();
  if (!name) return $('#er').textContent = 'Kitap adı boş olamaz.';
  if (!S.cats.length) return $('#er').textContent = 'Önce Ayarlar\'dan bir kategori ekle.';
  await DB.put('books', { ...(old || {}), ...(id ? { id } : {}), name, publisher: f.publisher.value.trim(), categoryId: +f.cat.value, created: old ? old.created : Date.now() });
  await load(); dlg.close(); render(); toast(id ? 'Kitap güncellendi' : 'Kitap eklendi');
}
function catForm(c) {
  modal(`<h3>${c ? 'Kategoriyi düzenle' : 'Kategori ekle'}</h3><form id="cf" data-id="${c ? c.id : ''}"><label>Kategori adı<input name="name" required maxlength="30" value="${esc(c ? c.name : '')}"></label>
  <p class="err" id="er"></p><div class="row"><button type="button" class="btn" data-x="c">İptal</button><button class="btn pri">Kaydet</button></div></form>`);
}

/* ---------- yedekleme ---------- */
function exportData() {
  const d = { app: 'deneme-takip', version: 1, exportedAt: new Date().toISOString(), categories: S.cats, books: S.books, trials: S.trials, prefs: S.prefs };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' }));
  a.download = `deneme-yedek-${today()}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Yedek dosyası oluşturuldu');
}
function validateBackup(d) {
  if (!d || typeof d !== 'object' || d.app !== 'deneme-takip') return 'Bu dosya bir Deneme Takip yedeği değil.';
  for (const k of ['categories', 'books', 'trials']) if (!Array.isArray(d[k])) return `Yedekte "${k}" bölümü eksik veya bozuk.`;
  const ci = new Set(), bi = new Set(), ti = new Set(), ok = n => Number.isInteger(n);
  for (const c of d.categories) { if (!ok(c.id) || typeof c.name !== 'string' || !c.name.trim() || ci.has(c.id)) return 'Yedekteki kategori kayıtları bozuk.'; ci.add(c.id); }
  for (const b of d.books) { if (!ok(b.id) || typeof b.name !== 'string' || !b.name.trim() || !ci.has(b.categoryId) || bi.has(b.id)) return 'Yedekteki kitap kayıtları bozuk.'; bi.add(b.id); }
  for (const t of d.trials) {
    if (![t.id, t.bookId, t.no, t.total, t.correct, t.wrong].every(ok) || !bi.has(t.bookId) || ti.has(t.id) || typeof t.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(t.date)
      || t.no < 1 || t.total < 1 || t.correct < 0 || t.wrong < 0 || t.correct + t.wrong > t.total) return 'Yedekteki deneme kayıtları bozuk.';
    ti.add(t.id);
  }
  return null;
}
async function importFile(file) {
  let d;
  try { d = JSON.parse(await file.text()); } catch { return toast('Dosya okunamadı: geçerli bir JSON değil.'); }
  const err = validateBackup(d); if (err) return toast(err);
  const ok = await ask('Yedeği geri yükle', `Yedekte <b>${d.books.length} kitap</b> ve <b>${d.trials.length} deneme</b> var.<br><br><b>Dikkat:</b> Şu anki tüm kitap ve denemelerin silinip yedektekilerle değiştirilecek. İstersen önce mevcut verini dışa aktar.`, 'Geri yükle');
  if (!ok) return;
  const trials = d.trials.map(t => ({ ...t, empty: t.total - t.correct - t.wrong, net: calcNet(t.correct, t.wrong), note: String(t.note || ''), tags: Array.isArray(t.tags) ? t.tags.map(String) : [], lessons: Array.isArray(t.lessons) ? t.lessons : [], duration: t.duration == null ? null : +t.duration }));
  try {
    await DB.replaceAll({ categories: d.categories.map(c => ({ id: c.id, name: String(c.name) })), books: d.books.map(b => ({ ...b, name: String(b.name), publisher: String(b.publisher || ''), created: +b.created || Date.now() })), trials });
    await load(); render(); toast('Yedek başarıyla geri yüklendi');
  } catch (e) { toast('Geri yükleme başarısız, mevcut verilerin değişmedi.'); }
}

/* ---------- olaylar ---------- */
const ACT = {
  go: d => go(d.v), addBook: () => bookForm(), editBook: d => bookForm(bookOf(+d.id)), openBook: d => go('book', +d.id),
  async delBook(d) {
    const b = bookOf(+d.id), n = trialsOf(b.id).length;
    if (await ask('Kitap silinsin mi?', `<b>${esc(b.name)}</b> kitabı silinecek. Kitaptaki <b>${n} deneme</b> de kalıcı olarak silinecek. Bu işlem geri alınamaz.`)) { await DB.delBook(b.id); await load(); render(); toast('Kitap silindi'); }
  },
  addTrial: d => trialForm(null, d.id ? +d.id : null), editTrial: d => trialForm(S.trials.find(t => t.id === +d.id)),
  async delTrial(d) { if (await ask('Deneme silinsin mi?', 'Bu deneme kalıcı olarak silinecek.')) { await DB.del('trials', +d.id); await load(); render(); toast('Deneme silindi'); } },
  fcat: d => { S.fCat = d.val; render(); },
  sortDir: () => { S.prefs.sortDir = S.prefs.sortDir === 'asc' ? 'desc' : 'asc'; savePrefs(); render(); },
  calPrev: () => { S.cal.m--; if (S.cal.m < 0) { S.cal.m = 11; S.cal.y--; } render(); },
  calNext: () => { S.cal.m++; if (S.cal.m > 11) { S.cal.m = 0; S.cal.y++; } render(); },
  calDay: d => { S.cal.sel = S.cal.sel === d.date ? null : d.date; render(); },
  theme: d => { S.prefs.theme = d.val; applyPrefs(); savePrefs(); render(); },
  accent: d => { S.prefs.accent = d.val; applyPrefs(); savePrefs(); render(); },
  addCat: () => catForm(), editCat: d => catForm(S.cats.find(c => c.id === +d.id)),
  async delCat(d) {
    const c = S.cats.find(x => x.id === +d.id), n = S.books.filter(b => b.categoryId === c.id).length;
    if (n) return toast(`Bu kategoride ${n} kitap var. Önce kitapları başka kategoriye taşı.`);
    if (await ask('Kategori silinsin mi?', `<b>${esc(c.name)}</b> kategorisi silinecek.`)) { await DB.del('categories', c.id); await load(); render(); }
  },
  export: exportData, import: () => { $('#file').value = ''; $('#file').click(); }
};
document.addEventListener('click', e => {
  if (e.target.closest('[data-x=c]')) return dlg.close();
  const el = e.target.closest('[data-act]'); if (el && ACT[el.dataset.act]) ACT[el.dataset.act](el.dataset);
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target;
  try {
    if (f.id === 'tf') await saveTrial(f); else if (f.id === 'bf') await saveBook(f);
    else if (f.id === 'cf') {
      const name = f.name.value.trim(); if (!name) return;
      await DB.put('categories', { ...(f.dataset.id ? { id: +f.dataset.id } : {}), name }); await load(); dlg.close(); render();
    }
  } catch (err) { toast('Kaydedilemedi: ' + err.message); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.closest('#tf')) calcLive();
  if (t.dataset.bind === 'font') { S.prefs.font = +t.value; $('#fv').textContent = t.value; applyPrefs(); }
});
document.addEventListener('change', e => {
  const t = e.target, b = t.dataset.bind;
  if (t.closest('#tf') && t.name === 'bookId' && !t.form.dataset.id) { t.form.no.value = nextNo(+t.value); t.form.total.value = lastTotal(+t.value); calcLive(); }
  if (!b) return;
  if (b === 'font') savePrefs();
  else if (b === 'sortBy') { S.prefs.sortBy = t.value; savePrefs(); render(); }
  else if (b === 'sortDirSel') { S.prefs.sortDir = t.value; savePrefs(); render(); }
  else if (b === 'stCat') { S.st.cat = t.value; S.st.book = 'all'; render(); }
  else if (b === 'stBook') { S.st.book = t.value; render(); }
});
$('#file').addEventListener('change', e => { if (e.target.files[0]) importFile(e.target.files[0]); });

/* ---------- başlangıç ---------- */
(async () => {
  try { await DB.init(); await load(); }
  catch (e) { $('#main').innerHTML = `<div class="card empty"><p>Veritabanı açılamadı: ${esc(e.message)}<br>Gizli sekmede veya depolama kapalıyken uygulama çalışmaz.</p></div>`; return; }
  const n = new Date(); S.cal = { y: n.getFullYear(), m: n.getMonth(), sel: null };
  applyPrefs(); render();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('Yeni sürüm yüklendi. Yenilemek için dokun.', () => location.reload()); });
  }
})();
