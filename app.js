/* ===== أوردراتي — core: storage, helpers, router, orders list, collection ===== */
const KEY = 'seller_orders_v1';
const STATUSES = ['جديد', 'متأكد', 'اتشرى', 'اتسلّم', 'ملغي'];
const OPEN_ST = ['جديد', 'متأكد'];
const CHANNELS = ['ماسنجر', 'واتساب', 'جروبات فيسبوك', 'تليجرام', 'تاني'];
const DEF_SUPPLIERS = ['Dragon', 'Pandora', 'FAN', 'Mesbah', 'Elmostafa', 'Daniella', 'Dahabi', 'Minas', 'Zomorda'];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

let DB = loadDB();
let F = { sup: 'all', ch: 'all', st: 'all', when: 'all' };
let SHARE = '';        // نص الرسالة المشتركة
let NEWORDER = null;   // مسودة الأوردر الجديد

/* التخزين: في الموبايل بنستخدم ذاكرة التطبيق، وفي المتصفح localStorage */
function rawGet() {
  try { if (window.AndroidStore) return window.AndroidStore.get(KEY); } catch (e) { }
  try { return localStorage.getItem(KEY); } catch (e) { return null; }
}
function rawSet(v) {
  try { if (window.AndroidStore) { window.AndroidStore.set(KEY, v); return; } } catch (e) { }
  try { localStorage.setItem(KEY, v); } catch (e) { }
}

function loadDB() {
  try {
    const raw = rawGet();
    if (raw) {
      const d = JSON.parse(raw);
      if (d && Array.isArray(d.orders)) return d;
    }
  } catch (e) { }
  return {
    suppliers: DEF_SUPPLIERS.map((n, i) => ({ id: 's' + (i + 1), name: n, phone: '', address: '' })),
    customers: [],
    orders: []
  };
}
function saveDB() { rawSet(JSON.stringify(DB)); }
function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
function num(n) { return Math.round(parseFloat(n) || 0); }
function money(n) { return num(n).toLocaleString('en-US') + ' ج.م'; }
function fmtDate(iso) { const d = new Date(iso); return d.getDate() + ' ' + MONTHS[d.getMonth()]; }
function fmtFull(iso) { const d = new Date(iso); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
function total(o) { return (o.items || []).reduce((a, i) => a + num(i.price), 0); }
function remain(o) { return Math.max(0, total(o) - num(o.deposit)); }
function supOf(id) { return DB.suppliers.find(s => s.id === id) || { name: '—', phone: '', address: '' }; }
function custOf(id) { return DB.customers.find(c => c.id === id) || null; }
function isOpen(o) { return OPEN_ST.indexOf(o.status) >= 0; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function waPhone(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.indexOf('00') === 0) d = d.slice(2);
  if (d.charAt(0) === '0') d = '20' + d.slice(1);
  return d;
}
function itemsText(o) { return (o.items || []).map(i => i.name).filter(Boolean).join(' + '); }
function statusPill(st) {
  const cls = st === 'اتسلّم' ? 'delivered' : st === 'متأكد' ? 'confirmed' : st === 'ملغي' ? 'cancelled' : st === 'اتشرى' ? 'bought' : '';
  return '<span class="pill ' + cls + '">' + esc(st) + '</span>';
}

/* ---------- أيقونات ---------- */
const ICONS = {
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.1 2.8-4.6 5.5-4.6S14 15.9 14.6 19"/><path d="M16 5.4a3 3 0 0 1 0 5.6"/><path d="M17.5 14.6c1.7.6 2.7 2 3 4.4"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.4"/><path d="M16 16l4.2 4.2"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="M8 8.5h8M8 12h8M8 15.5h5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5.5v13M5.5 12h13"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.2 12 4l8.5 4.2v7.6L12 20l-8.5-4.2z"/><path d="M3.5 8.2 12 12.4l8.5-4.2M12 12.4V20"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7"/><path d="M6.2 7l.9 12.1a1.5 1.5 0 0 0 1.5 1.4h6.8a1.5 1.5 0 0 0 1.5-1.4L17.8 7"/></svg>',
  dots: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="19" r="1.9"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg>'
};
function ico(n, extra) { return '<span class="ic"' + (extra ? ' style="' + extra + '"' : '') + '>' + (ICONS[n] || '') + '</span>'; }

/* ---------- router ---------- */
function route() {
  const h = (location.hash || '#/orders').replace(/^#\/?/, '');
  const p = h.split('/');
  return { name: p[0] || 'orders', id: p[1] || '' };
}
function go(h) { location.hash = h; }
function render() {
  const r = route();
  let html = '';
  if (r.name === 'new') html = viewNew();
  else if (r.name === 'collect') html = viewCollect();
  else if (r.name === 'suppliers') html = viewSuppliers();
  else if (r.name === 'supplier') html = viewSupplier(r.id);
  else if (r.name === 'order') html = viewOrder(r.id);
  else if (r.name === 'customers') html = viewCustomers();
  else html = viewOrders();
  document.getElementById('app').innerHTML = html;
  window.scrollTo(0, 0);
}

/* ---------- small ui helpers ---------- */
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 1900);
}
function closeSheet() { const s = document.getElementById('sheet'); s.hidden = true; s.innerHTML = ''; }
function sheet(html) {
  const s = document.getElementById('sheet');
  s.innerHTML = '<div class="sheet"><div class="grab"></div>' + html + '</div>';
  s.hidden = false;
  s.onclick = e => { if (e.target === s) closeSheet(); };
}
function nav(active) {
  const tabs = [['orders', 'الأوردرات', 'list'], ['new', 'أوردر جديد', 'plus'], ['collect', 'تجميع', 'box']];
  return '<div class="nav">' + tabs.map(t =>
    '<a href="#/' + t[0] + '" class="' + (active === t[0] ? 'on' : '') + '">' + ico(t[2]) + t[1] + '</a>'
  ).join('') + '</div>';
}


/* ---------- نسخة احتياطية: تصدير واستيراد ---------- */
function buildBackup() {
  return JSON.stringify({
    app: 'orders', version: 1, exportedAt: new Date().toISOString(),
    suppliers: DB.suppliers, customers: DB.customers, orders: DB.orders
  }, null, 2);
}
function parseBackup(text) {
  const d = JSON.parse(text);
  if (!d || !Array.isArray(d.orders) || !Array.isArray(d.suppliers)) throw new Error('bad file');
  return { suppliers: d.suppliers, customers: Array.isArray(d.customers) ? d.customers : [], orders: d.orders };
}
function applyBackup(text) {
  const d = parseBackup(text);
  DB = { suppliers: d.suppliers, customers: d.customers, orders: d.orders };
  saveDB();
  return { orders: DB.orders.length, customers: DB.customers.length, suppliers: DB.suppliers.length };
}
function dataSheet() {
  sheet('<h3>البيانات</h3>' +
    '<button class="opt" onclick="exportData()"><span class="av">⬇</span><span style="flex:1"><b style="display:block">صدّر نسخة</b>' +
    '<span class="small muted">ملف فيه كل الأوردرات والعميلات والموردين</span></span></button>' +
    '<a class="opt" href="orders.apk" download style="text-decoration:none;color:inherit"><span class="av">⬇</span><span style="flex:1"><b style="display:block">نزّل نسخة الأب (APK)</b>' +
    '<span class="small muted">تتثبت على الموبايل وتشتغل من غير نت</span></span></a>' +
    '<button class="opt" onclick="importSheet()"><span class="av">⬆</span><span style="flex:1"><b style="display:block">استورد نسخة</b>' +
    '<span class="small muted">يرجّع البيانات من ملف حفظته</span></span></button>' +
    '<div class="hint" style="text-align:right;margin-top:12px">' + DB.orders.length + ' أوردر • ' + DB.customers.length + ' عميلة • ' + DB.suppliers.length + ' مورد</div>');
}
function exportData() {
  const text = buildBackup();
  const name = 'orders-' + new Date().toISOString().slice(0, 10) + '.json';
  let ok = false;
  try {
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 2000);
    ok = true;
  } catch (e) { }
  sheet('<h3>نسخة من بياناتك</h3>' +
    '<div class="hint" style="text-align:right">' +
    (ok ? 'نزل ملف باسم ' + esc(name) + '. احفظه أو ابعته لنفسك على واتساب.' : 'انسخ النص ده واحفظه في مكان آمن.') +
    '</div>' +
    '<textarea id="expbox" readonly style="height:140px;direction:ltr;font-size:11px;text-align:left">' + esc(text) + '</textarea>' +
    '<button class="btn sec" style="margin-top:8px" onclick="copyExport()">انسخ النص كمان</button>' +
    '<button class="btn" style="margin-top:8px" onclick="closeSheet()">تم</button>');
}
function copyExport() {
  const t = document.getElementById('expbox');
  if (!t) return;
  t.removeAttribute('readonly'); t.focus(); t.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) { }
  t.setAttribute('readonly', 'readonly');
  toast(ok ? 'اتنسخ' : 'علّم على النص وانسخه');
}
function importSheet() {
  sheet('<h3>استورد نسخة</h3>' +
    '<div class="hint" style="text-align:right">اختار ملف النسخة اللي حفظته (آخر ملف بتحمله من هنا).</div>' +
    '<input type="file" id="impfile" accept=".json,application/json" style="display:none" onchange="doImport(this)">' +
    '<button class="btn" onclick="document.getElementById(\'impfile\').click()">اختار الملف</button>' +
    '<div style="height:10px"></div>' +
    '<button class="btn sec" onclick="closeSheet()">إلغاء</button>');
}
function doImport(input) {
  const f = input && input.files && input.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = function () {
    let d;
    try { d = parseBackup(String(r.result)); } catch (e) { toast('الملف مش صالح'); return; }
    const msg = 'هيستبدل ' + DB.orders.length + ' أوردر عندك بـ ' + d.orders.length + ' أوردر من الملف. نكمّل؟';
    if (!confirm(msg)) return;
    try {
      const n = applyBackup(String(r.result));
      closeSheet(); go('#/orders'); render();
      toast('اترجعت ' + n.orders + ' أوردر');
    } catch (e) { toast('حصلت مشكلة في الاستيراد'); }
  };
  r.readAsText(f);
}

/* ---------- orders list ---------- */
function filtered() {
  const now = new Date();
  return DB.orders.filter(o => {
    if (F.sup !== 'all' && o.supplierId !== F.sup) return false;
    if (F.ch !== 'all' && o.channel !== F.ch) return false;
    if (F.st !== 'all' && o.status !== F.st) return false;
    if (F.when !== 'all') {
      const d = new Date(o.date);
      if (F.when === 'today') { if (d.toDateString() !== now.toDateString()) return false; }
      else if (F.when === 'week') { if ((now - d) > 7 * 864e5) return false; }
      else if (F.when === 'month') { if (d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear()) return false; }
    }
    return true;
  }).sort((a, b) => new Date(b.date) - new Date(a.date));
}
function viewOrders() {
  const list = filtered();
  const sum = list.reduce((a, o) => a + total(o), 0);
  const openCount = DB.orders.filter(isOpen).length;
  let h = '<div class="bar"><button class="iconbtn" onclick="go(\'#/suppliers\')" title="الموردين">' + ICONS.users + '</button>' +
    '<span class="t">الأوردرات</span>' +
    '<button class="iconbtn plain" onclick="go(\'#/customers\')" title="العميلات">' + ICONS.search + '</button>' +
    '<button class="iconbtn plain" onclick="dataSheet()" title="البيانات">' + ICONS.dots + '</button></div><main>';

  h += '<div class="chips">' +
    '<button class="chip ' + (F.sup === 'all' ? 'on' : '') + '" onclick="setF(\'sup\',\'all\')">الكل (' + DB.orders.length + ')</button>' +
    DB.suppliers.map(s => {
      const n = DB.orders.filter(o => o.supplierId === s.id).length;
      return '<button class="chip ' + (F.sup === s.id ? 'on' : '') + '" onclick="setF(\'sup\',\'' + s.id + '\')">' + esc(s.name) + (n ? ' (' + n + ')' : '') + '</button>';
    }).join('') + '</div>';

  h += '<div class="row" style="margin:8px 0 6px">' +
    sel('ch', 'القناة', [['all', 'كل القنوات']].concat(CHANNELS.map(c => [c, c]))) +
    sel('st', 'الحالة', [['all', 'كل الحالات']].concat(STATUSES.map(s => [s, s]))) +
    sel('when', 'التاريخ', [['all', 'كل الوقت'], ['today', 'النهارده'], ['week', 'آخر 7 أيام'], ['month', 'الشهر ده']]) +
    '</div>';

  h += '<div class="small muted" style="font-weight:700;margin:2px 2px 9px">' +
    list.length + ' أوردر • ' + money(sum) + (openCount ? ' • ' + openCount + ' مفتوح' : '') + '</div>';

  if (!list.length) {
    h += '<div class="empty">مفيش أوردرات هنا.<br>اضغط "أوردر جديد" وزوّد أول واحد.</div>';
  } else {
    h += list.map(o => {
      const c = custOf(o.customerId);
      const nm = (c && c.name) || o.customerName || 'عميلة';
      return '<a class="ocard" href="#/order/' + o.id + '">' +
        '<div class="top"><span class="who">' + esc(nm) + '</span>' + statusPill(o.status) +
        '<span class="when">' + fmtDate(o.date) + '</span></div>' +
        '<div class="what">' + esc(itemsText(o) || 'من غير أصناف') + '</div>' +
        '<div class="bot"><span class="sup">' + esc(supOf(o.supplierId).name) + '</span>' +
        (o.channel ? '<span class="pill">' + esc(o.channel) + '</span>' : '') +
        '<span class="tot">' + money(total(o)) + '</span></div></a>';
    }).join('');
  }
  h += '</main>' + nav('orders');
  return h;
}
function sel(key, label, opts) {
  return '<div><select onchange="setF(\'' + key + '\', this.value)" aria-label="' + label + '">' +
    opts.map(o => '<option value="' + esc(o[0]) + '"' + (F[key] === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') +
    '</select></div>';
}
function setF(k, v) { F[k] = v; render(); }

/* ---------- collection by supplier ---------- */
function viewCollect() {
  const open = DB.orders.filter(isOpen);
  const groups = DB.suppliers.map(s => ({ s, list: open.filter(o => o.supplierId === s.id) })).filter(g => g.list.length);
  const need = open.reduce((a, o) => a + (o.bought ? 0 : total(o)), 0);
  let h = '<div class="bar"><span class="sp"></span><span class="t">تجميع بالموردين</span><span class="sp"></span></div><main>';
  h += '<div class="sum"><div class="box"><b>' + open.filter(o => !o.bought).length + '</b><span>أوردر لسه متشتراش</span></div>' +
    '<div class="box"><b>' + money(need) + '</b><span>المطلوب تشتريه</span></div></div>';
  if (!groups.length) {
    h += '<div class="empty">مفيش أوردرات مفتوحة.<br>كل حاجة اتشريت 👌</div>';
  }
  h += groups.map(g => {
    const left = g.list.filter(o => !o.bought).reduce((a, o) => a + total(o), 0);
    return '<div class="grp"><div class="hd">' + esc(g.s.name) + '<span class="n">' + g.list.length + ' أوردر</span></div>' +
      g.list.map(o => {
        const c = custOf(o.customerId);
        const nm = (c && c.name) || o.customerName || '';
        return '<div class="it"><button class="tick ' + (o.bought ? 'on' : '') + '" onclick="toggleBought(\'' + o.id + '\')" aria-label="اتشرى">' + (o.bought ? '✓' : '') + '</button>' +
          '<span class="nm"><b style="' + (o.bought ? 'text-decoration:line-through;color:#9AA5A1' : '') + '">' + esc(itemsText(o) || 'أوردر') + '</b>' +
          '<span>' + esc(nm) + '</span></span><span class="pr" style="' + (o.bought ? 'color:#9AA5A1' : '') + '">' + money(total(o)) + '</span></div>';
      }).join('') +
      '<div class="ft"><span>الباقي عليه</span><b>' + money(left) + '</b></div></div>';
  }).join('');
  h += '<div class="hint">علم على الأوردر لما تشتريه من المورد، وحالته تتحول لـ"اتشرى" لوحدها.</div>';
  h += '</main>' + nav('collect');
  return h;
}
function toggleBought(id) {
  const o = DB.orders.find(x => x.id === id);
  if (!o) return;
  o.bought = !o.bought;
  if (o.bought) o.status = 'اتشرى';
  else if (o.status === 'اتشرى') o.status = 'متأكد';
  saveDB(); render();
}

document.addEventListener('DOMContentLoaded', () => {
  if (!location.hash) location.hash = '#/orders';
  render();
  if (window.__sharedText) { SHARE = window.__sharedText; go('#/new'); }
});
window.addEventListener('hashchange', render);
window.__sharedReady = function (txt) { SHARE = txt || ''; go('#/new'); render(); };
