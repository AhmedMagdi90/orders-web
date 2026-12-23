/* ===== أوردراتي — views: new order, order detail, suppliers, supplier, customers ===== */

/* ---------- new order ---------- */
function newDraft() {
  return { name: '', phone: '', channel: '', supplierId: '', items: [{ name: '', price: '' }], deposit: '', note: '', customerId: '', date: new Date().toISOString() };
}
function viewNew() {
  if (!NEWORDER) NEWORDER = newDraft();
  const d = NEWORDER;
  let h = '<div class="bar"><span class="sp"></span><span class="t">أوردر جديد</span><span class="sp"></span></div><main>';

  if (SHARE) {
    h += '<div class="shared"><div class="hd">💬 الرسالة اللي شاركتها</div><div class="tx">' + esc(SHARE) + '</div>' +
      '<div class="cap">النص زي ما هو. اقراه واملا البيانات تحت.</div></div>';
  }

  h += '<div class="field"><div class="lbl">اسم العميلة</div>' +
    '<input class="input" id="f-name" value="' + esc(d.name) + '" placeholder="اكتب الاسم" oninput="setName(this.value)"></div>' +
    '<div class="field"><div class="lbl">رقم الموبايل</div>' +
    '<input class="input" id="f-phone" value="' + esc(d.phone) + '" inputmode="tel" dir="ltr" style="text-align:right" placeholder="01xxxxxxxxx" oninput="setPhone(this.value)"></div>' +
    '<div id="matchbox"></div>';

  h += '<div class="field"><div class="lbl">جت من</div><div class="chips">' +
    CHANNELS.map(c => '<button class="chip ' + (d.channel === c ? 'on' : '') + '" onclick="setChannel(\'' + c + '\')">' + c + '</button>').join('') +
    '</div></div>';

  h += '<div class="field"><div class="lbl">المورد</div>' +
    '<button class="input" style="text-align:right;display:flex;align-items:center;justify-content:space-between" onclick="pickSupplier()">' +
    '<span style="' + (d.supplierId ? '' : 'color:#9AA5A1') + '">' + (d.supplierId ? esc(supOf(d.supplierId).name) : 'اختار المورد') + '</span><span class="muted">▾</span></button></div>';

  h += '<div class="field"><div class="lbl">الأصناف</div><div class="items" id="itemsbox"></div>' +
    '<button class="btn sec sm" style="margin-top:4px" onclick="addItem()">+ ضيف صنف</button></div>';

  h += '<div class="row"><div class="field"><div class="lbl">العربون</div>' +
    '<input class="input" inputmode="numeric" value="' + esc(d.deposit) + '" placeholder="0" oninput="setDeposit(this.value)"></div>' +
    '<div class="field"><div class="lbl">الإجمالي</div><div class="input" style="display:flex;align-items:center;background:#F1F7F5;border-color:#DCEAE5">' +
    '<b style="color:#0E7A64">' + money(draftTotal()) + '</b></div></div></div>';

  h += '<div class="field"><div class="lbl">ملاحظة (اختياري)</div>' +
    '<textarea id="f-note" placeholder="مقاس، لون، أي حاجة" oninput="NEWORDER.note=this.value">' + esc(d.note) + '</textarea></div>';

  h += '<div class="hint">لو الاسم أو الموبايل بيفكّرك بعميلة محفوظة، هتلاقيها ظهرت فوق قبل ما تكمّل.</div>';
  h += '</main>';
  h += '<div class="savebar"><button class="btn" onclick="saveOrder(false)">حفظ الأوردر</button>' +
    '<button class="btn sec" onclick="saveOrder(true)">حفظ وضيف تاني</button></div>';
  setTimeout(() => { paintItems(); checkMatch(); }, 0);
  return h;
}
function draftTotal() { return (NEWORDER.items || []).reduce((a, i) => a + num(i.price), 0); }
function setName(v) { NEWORDER.name = v; checkMatch(); }
function setPhone(v) { NEWORDER.phone = v; checkMatch(); }
function setChannel(c) { NEWORDER.channel = c; render(); }
function setDeposit(v) { NEWORDER.deposit = v; }
function paintItems() {
  const box = document.getElementById('itemsbox');
  if (!box) return;
  box.innerHTML = NEWORDER.items.map((it, i) =>
    '<div class="irow"><input class="input nm" value="' + esc(it.name) + '" placeholder="اسم الصنف" oninput="setItem(' + i + ',\'name\',this.value)">' +
    '<input class="input pr" inputmode="numeric" value="' + esc(it.price) + '" placeholder="السعر" oninput="setItem(' + i + ',\'price\',this.value)">' +
    (NEWORDER.items.length > 1 ? '<button class="del" onclick="removeItem(' + i + ')">✕</button>' : '<span style="width:36px;flex:0 0 36px"></span>') + '</div>'
  ).join('');
}
function setItem(i, f, v) {
  NEWORDER.items[i][f] = v;
  const tot = document.querySelector('main .input[style*="F1F7F5"] b');
  if (tot) tot.textContent = money(draftTotal());
}
function addItem() { NEWORDER.items.push({ name: '', price: '' }); paintItems(); }
function removeItem(i) { NEWORDER.items.splice(i, 1); paintItems(); }

function pickSupplier() {
  let h = '<h3>اختار المورد</h3>';
  h += DB.suppliers.map(s => '<button class="opt" onclick="chooseSupplier(\'' + s.id + '\')"><span class="av">' + esc(s.name.slice(0, 1)) + '</span>' + esc(s.name) + '</button>').join('');
  h += '<button class="opt" style="color:#0E7A64;font-weight:800" onclick="sheetAddSupplier()">＋ ضيف مورد جديد</button>';
  sheet(h);
}
function chooseSupplier(id) { NEWORDER.supplierId = id; closeSheet(); render(); }
function sheetAddSupplier() {
  sheet('<h3>مورد جديد</h3>' +
    '<div class="field"><div class="lbl">اسم المورد</div><input class="input" id="ns-name" placeholder="مثال: Dragon"></div>' +
    '<div class="field"><div class="lbl">الموبايل (اختياري)</div><input class="input" id="ns-phone" inputmode="tel" dir="ltr" style="text-align:right" placeholder="01xxxxxxxxx"></div>' +
    '<button class="btn" onclick="addSupplierFromSheet()">حفظ المورد</button>');
}
function addSupplierFromSheet() {
  const n = (document.getElementById('ns-name').value || '').trim();
  if (!n) { toast('اكتب اسم المورد'); return; }
  const s = { id: uid('s'), name: n, phone: (document.getElementById('ns-phone').value || '').trim(), address: '' };
  DB.suppliers.push(s); saveDB();
  if (NEWORDER) NEWORDER.supplierId = s.id;
  closeSheet(); render(); toast('اتضاف المورد');
}

/* ---------- customer match (name OR phone) ---------- */
function norm(s) { return String(s || '').trim().replace(/\s+/g, ' ').toLowerCase(); }
function digits(s) { return String(s || '').replace(/\D/g, ''); }
function findCustomers(name, phone) {
  const n = norm(name), p = digits(phone);
  const out = [];
  DB.customers.forEach(c => {
    const cn = norm(c.name), cp = digits(c.phone);
    let why = [];
    if (n && n.length > 1 && cn && (cn === n || cn.indexOf(n) === 0 || n.indexOf(cn) === 0)) why.push('الاسم');
    if (p && p.length > 5 && cp && (cp === p || cp.slice(-9) === p.slice(-9))) why.push('الموبايل');
    if (why.length) out.push({ c, why: why });
  });
  return out;
}
function checkMatch() {
  const box = document.getElementById('matchbox');
  if (!box || !NEWORDER) return;
  if (NEWORDER.customerId) {
    const c = custOf(NEWORDER.customerId);
    box.innerHTML = '<div class="banner">✓ عميلة محفوظة: ' + esc(c ? c.name : NEWORDER.name) +
      '<span class="s">اتأكدت إنها هي</span></div>';
    return;
  }
  const hits = findCustomers(NEWORDER.name, NEWORDER.phone);
  if (!hits.length) { box.innerHTML = ''; return; }
  const { c, why } = hits[0];
  const her = DB.orders.filter(o => o.customerId === c.id).sort((a, b) => new Date(b.date) - new Date(a.date));
  const spent = her.reduce((a, o) => a + total(o), 0);
  let h = '<div class="banner">عميلة محفوظة عندك<span class="s">' + (why.length === 2 ? 'نفس الاسم والموبايل' : 'نفس ' + why[0]) + '</span></div>';
  h += '<div class="wcard"><div class="wh"><span class="av">' + esc((c.name || '؟').slice(0, 1)) + '</span>' +
    '<span><div class="n">' + esc(c.name) + '</div><div class="m"><bdi dir="ltr">' + esc(c.phone || '') + '</bdi></div></span>' +
    (c.channel ? '<span class="ch">' + esc(c.channel) + '</span>' : '') + '</div>';
  h += her.slice(0, 4).map(o => '<div class="hrow"><span class="d">' + fmtDate(o.date) + '</span>' +
    '<span class="w">' + esc(itemsText(o) || 'أوردر') + '</span>' + statusPill(o.status) + '<span class="a">' + num(total(o)) + '</span></div>').join('');
  h += '<div class="htot"><span>' + her.length + ' أوردر • إجمالي اشترته</span><span><b>' + money(spent) + '</b></span></div></div>';
  h += '<div class="row" style="margin-bottom:14px"><button class="btn sm" style="flex:1" onclick="useCustomer(\'' + c.id + '\')">دي هي، كمّل الأوردر</button>' +
    '<button class="btn sec sm" onclick="notHer()">مش هي</button></div>';
  if (hits.length > 1) h += '<div class="hint">فيه ' + (hits.length - 1) + ' عميلة تانية قريبة من الاسم.</div>';
  box.innerHTML = h;
}
function useCustomer(id) {
  const c = custOf(id);
  if (!c) return;
  NEWORDER.customerId = c.id;
  NEWORDER.name = c.name;
  if (!NEWORDER.phone) NEWORDER.phone = c.phone || '';
  if (!NEWORDER.channel && c.channel) NEWORDER.channel = c.channel;
  const n = document.getElementById('f-name'), p = document.getElementById('f-phone');
  if (n) n.value = NEWORDER.name;
  if (p) p.value = NEWORDER.phone;
  render();
  toast('كمّل الأوردر');
}
function notHer() {
  NEWORDER.customerId = '';
  NEWORDER._skip = [norm(NEWORDER.name) + '|' + digits(NEWORDER.phone)];
  const box = document.getElementById('matchbox');
  if (box) box.innerHTML = '<div class="banner" style="background:#FBF1DC;color:#8A5E00">عميلة جديدة<span class="s">هتتحفظ لوحدها</span></div>';
}

function saveOrder(again) {
  const d = NEWORDER;
  const name = (d.name || '').trim();
  if (!name) { toast('اكتب اسم العميلة'); return; }
  if (!d.supplierId) { toast('اختار المورد'); return; }
  const items = d.items.filter(i => (i.name || '').trim());
  if (!items.length) { toast('ضيف صنف واحد على الأقل'); return; }

  let cust = d.customerId ? custOf(d.customerId) : null;
  if (!cust) {
    cust = { id: uid('c'), name: name, phone: (d.phone || '').trim(), channel: d.channel || '', note: '' };
    DB.customers.push(cust);
  } else {
    cust.name = name || cust.name;
    if (d.phone) cust.phone = d.phone.trim();
    if (d.channel) cust.channel = d.channel;
  }

  const o = {
    id: uid('o'), customerId: cust.id, customerName: cust.name, phone: cust.phone,
    channel: d.channel || '', supplierId: d.supplierId,
    items: items.map(i => ({ name: i.name.trim(), price: num(i.price) })),
    deposit: num(d.deposit), status: 'جديد', bought: false,
    date: d.date || new Date().toISOString(), note: (d.note || '').trim()
  };
  DB.orders.push(o);
  saveDB();
  NEWORDER = null; SHARE = '';
  if (again) { go('#/new'); render(); toast('اتحفظ الأوردر'); }
  else { location.hash = '#/order/' + o.id; render(); toast('اتحفظ الأوردر'); }
}

/* ---------- order detail ---------- */
function viewOrder(id) {
  const o = DB.orders.find(x => x.id === id);
  if (!o) return '<div class="bar"><span class="sp"></span><span class="t">أوردر</span><span class="sp"></span></div><main><div class="empty">الأوردر مش موجود.</div></main>';
  const c = custOf(o.customerId);
  const nm = (c && c.name) || o.customerName;
  const sup = supOf(o.supplierId);
  let h = '<div class="bar"><button class="iconbtn plain" onclick="go(\'#/orders\')">›</button>' +
    '<span class="t">' + esc(nm) + '</span>' +
    '<button class="iconbtn plain" onclick="delOrder(\'' + o.id + '\')" style="color:#B4402F">' + ICONS.trash + '</button></div><main>';

  h += '<div class="seg" style="margin:2px 0 12px">' + STATUSES.map(s =>
    '<button class="chip ' + (o.status === s ? 'on' : '') + '" onclick="setStatus(\'' + o.id + '\',\'' + s + '\')">' + s + '</button>').join('') + '</div>';

  h += '<div class="card" style="padding:12px 13px;margin-bottom:10px">' +
    (o.items || []).map(i => '<div class="kv"><span>' + esc(i.name) + '</span><b>' + money(i.price) + '</b></div>').join('') +
    '<div class="kv"><span>الإجمالي</span><b style="color:#0E7A64">' + money(total(o)) + '</b></div>' +
    (num(o.deposit) ? '<div class="kv"><span>عربون مدفوع</span><b>' + money(o.deposit) + '</b></div>' +
      '<div class="kv"><span>الباقي على العميلة</span><b>' + money(remain(o)) + '</b></div>' : '') +
    (o.note ? '<div class="kv"><span>ملاحظة</span><span style="font-weight:600">' + esc(o.note) + '</span></div>' : '') +
    '</div>';

  h += '<div class="card" style="padding:12px 13px;margin-bottom:10px">' +
    '<div class="kv" style="border:0;padding-top:0"><span class="muted">المورد</span><b>' + esc(sup.name) + '</b></div>' +
    (sup.phone ? '<div class="kv"><span class="muted">موبايل المورد</span><b><bdi dir="ltr">' + esc(sup.phone) + '</bdi></b></div>' : '') +
    '<div class="kv"><span class="muted">القناة</span><b>' + esc(o.channel || '—') + '</b></div>' +
    '<div class="kv"><span class="muted">التاريخ</span><b>' + fmtFull(o.date) + '</b></div>' +
    '<div class="kv"><span class="muted">اتشترى من المورد؟</span><b>' + (o.bought ? 'أيوه' : 'لسه') + '</b></div>' +
    '<button class="btn sec sm" style="margin-top:10px;width:100%" onclick="go(\'#/supplier/' + sup.id + '\')">افتح صفحة المورد</button>' +
    '</div>';

  h += '<div class="lbl">الرسالة للمورد</div><div class="preview" id="watext">' + esc(waText(o)) + '</div>';

  h += '<div class="row" style="margin-bottom:12px">' +
    '<button class="btn wa" onclick="sendWa(\'' + o.id + '\')">ابعت الأوردر على واتساب</button></div>';
  if (!sup.phone) h += '<div class="hint">مفيش رقم للمورد ' + esc(sup.name) + '. ضيفه من صفحة الموردين عشان الزرار يفتح الشات.</div>';
  h += '<button class="btn sec" onclick="copyWa(\'' + o.id + '\')">انسخ الرسالة</button>';
  h += '</main>';
  return h;
}
function setStatus(id, st) {
  const o = DB.orders.find(x => x.id === id);
  if (!o) return;
  o.status = st;
  if (st === 'اتشرى') o.bought = true;
  saveDB(); render();
}
function delOrder(id) {
  if (!confirm('تحذف الأوردر ده؟')) return;
  DB.orders = DB.orders.filter(o => o.id !== id);
  saveDB(); go('#/orders'); render(); toast('اتحذف');
}
function waText(o) {
  const c = custOf(o.customerId);
  const nm = (c && c.name) || o.customerName;
  const ph = (c && c.phone) || o.phone;
  const lines = ['أوردر جديد', 'العميلة: ' + nm];
  if (ph) lines.push('الموبايل: ' + ph);
  lines.push('الأصناف:');
  (o.items || []).forEach(i => lines.push('• ' + i.name + ' — ' + num(i.price) + ' ج.م'));
  lines.push('الإجمالي: ' + num(total(o)) + ' ج.م');
  if (num(o.deposit)) lines.push('عربون: ' + num(o.deposit) + ' ج.م');
  if (num(o.deposit)) lines.push('الباقي: ' + num(remain(o)) + ' ج.م');
  if (o.note) lines.push('ملاحظة: ' + o.note);
  lines.push('التاريخ: ' + fmtFull(o.date));
  return lines.join('\n');
}
function sendWa(id) {
  const o = DB.orders.find(x => x.id === id);
  if (!o) return;
  const sup = supOf(o.supplierId);
  const ph = waPhone(sup.phone);
  const txt = encodeURIComponent(waText(o));
  if (!ph) { copyWa(id); toast('مفيش رقم للمورد — الرسالة اتنسخت'); return; }
  window.open('https://wa.me/' + ph + '?text=' + txt, '_blank');
}
function copyWa(id) {
  const o = DB.orders.find(x => x.id === id);
  if (!o) return;
  const t = waText(o);
  if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast('اتنسخت'), () => toast('مش عارف أنسخ'));
  else toast('مش عارف أنسخ');
}

/* ---------- suppliers ---------- */
function viewSuppliers() {
  let h = '<div class="bar"><button class="iconbtn plain" onclick="go(\'#/orders\')">›</button><span class="t">الموردين</span>' +
    '<button class="iconbtn plain" onclick="sheetAddSupplier()" style="color:#0E7A64">' + ICONS.plus + '</button></div><main>';
  h += DB.suppliers.map(s => {
    const open = DB.orders.filter(o => o.supplierId === s.id && isOpen(o));
    const owed = open.filter(o => !o.bought).reduce((a, o) => a + total(o), 0);
    return '<a class="ocard" href="#/supplier/' + s.id + '">' +
      '<div class="top"><span class="who">' + esc(s.name) + '</span>' +
      '<span class="when"><bdi dir="ltr">' + esc(s.phone || 'مفيش رقم') + '</bdi></span></div>' +
      '<div class="bot"><span class="pill">' + open.length + ' أوردر مفتوح</span>' +
      '<span class="tot" style="font-size:13px;color:#0E7A64">' + money(owed) + ' عليه</span></div></a>';
  }).join('');
  h += '<div class="hint">دوس على أي مورد تشوف المطلوب منه وبياناته.</div></main>';
  return h;
}
function viewSupplier(id) {
  const s = supOf(id);
  if (!s.id) return '<div class="bar"><span class="sp"></span><span class="t">مورد</span><span class="sp"></span></div><main><div class="empty">المورد مش موجود.</div></main>';
  const orders = DB.orders.filter(o => o.supplierId === id && isOpen(o));
  const rows = [];
  orders.forEach(o => {
    const c = custOf(o.customerId);
    (o.items || []).forEach(i => rows.push({ o, i, cust: (c && c.name) || o.customerName }));
  });
  const need = rows.filter(r => !r.o.bought).reduce((a, r) => a + num(r.i.price), 0);
  const owedAll = orders.filter(o => !o.bought).reduce((a, o) => a + total(o), 0);

  let h = '<div class="bar"><button class="iconbtn plain" onclick="go(\'#/suppliers\')">›</button><span class="t">' + esc(s.name) + '</span>' +
    '<button class="iconbtn plain" onclick="delSupplier(\'' + s.id + '\')" style="color:#B4402F">' + ICONS.trash + '</button></div><main>';

  h += '<div class="sum"><div class="box"><b>' + orders.length + '</b><span>أوردر مفتوح</span></div>' +
    '<div class="box"><b>' + money(owedAll) + '</b><span>المطلوب منه</span></div></div>';

  h += '<div class="lbl">المطلوب منه</div><div class="card" style="padding:4px 0;margin-bottom:14px">';
  if (!rows.length) h += '<div class="empty" style="padding:22px">مفيش حاجة مطلوبة منه.</div>';
  rows.forEach(r => {
    const done = r.o.bought;
    h += '<div class="it" style="display:flex;align-items:center;gap:9px;padding:9px 13px;border-bottom:1px solid #F5F4F0">' +
      '<button class="tick ' + (done ? 'on' : '') + '" onclick="toggleBought(\'' + r.o.id + '\')">' + (done ? '✓' : '') + '</button>' +
      '<span style="flex:1;min-width:0"><b style="display:block;font-size:13px;' + (done ? 'text-decoration:line-through;color:#9AA5A1' : '') + '">' + esc(r.i.name) + '</b>' +
      '<span style="font-size:10.5px;color:#9AA5A1;font-weight:600">' + esc(r.cust) + '</span></span>' +
      '<span style="font-size:13px;font-weight:700;' + (done ? 'color:#9AA5A1' : '') + '">' + money(r.i.price) + '</span></div>';
  });
  h += '<div class="ft" style="display:flex;justify-content:space-between;padding:9px 13px;font-size:11.5px;font-weight:700;color:#5D6B67">' +
    '<span>الباقي عليه</span><b style="color:#0E7A64">' + money(need) + '</b></div></div>';

  h += '<div class="lbl">بياناته</div>' +
    '<div class="field"><div class="lbl">اسم المورد</div><input class="input" id="sp-name" value="' + esc(s.name) + '"></div>' +
    '<div class="field"><div class="lbl">الموبايل</div><input class="input" id="sp-phone" value="' + esc(s.phone || '') + '" inputmode="tel" dir="ltr" style="text-align:right"></div>' +
    '<div class="field"><div class="lbl">العنوان</div><input class="input" id="sp-addr" value="' + esc(s.address || '') + '"></div>';
  h += '</main><div class="savebar"><button class="btn" onclick="saveSupplier(\'' + s.id + '\')">حفظ البيانات</button></div>';
  return h;
}
function saveSupplier(id) {
  const s = supOf(id);
  if (!s.id) return;
  s.name = (document.getElementById('sp-name').value || '').trim() || s.name;
  s.phone = (document.getElementById('sp-phone').value || '').trim();
  s.address = (document.getElementById('sp-addr').value || '').trim();
  saveDB(); render(); toast('اتحفظ');
}
function delSupplier(id) {
  const open = DB.orders.filter(o => o.supplierId === id && isOpen(o)).length;
  if (open) { toast('مش هينفع تحذفه وفيه ' + open + ' أوردر مفتوح'); return; }
  if (!confirm('تحذف المورد ده؟')) return;
  DB.suppliers = DB.suppliers.filter(s => s.id !== id);
  saveDB(); go('#/suppliers'); render(); toast('اتحذف');
}

/* ---------- customers ---------- */
function viewCustomers() {
  const list = DB.customers.slice().sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  let h = '<div class="bar"><button class="iconbtn plain" onclick="go(\'#/orders\')">›</button><span class="t">العميلات</span><span class="sp"></span></div><main>';
  h += '<div class="field"><input class="input" id="cq" placeholder="دوّر بالاسم أو الموبايل" oninput="paintCustomers(this.value)"></div><div id="clist"></div></main>';
  setTimeout(() => paintCustomers(''), 0);
  return h;
}
function paintCustomers(q) {
  const box = document.getElementById('clist');
  if (!box) return;
  const n = norm(q), d = digits(q);
  const list = DB.customers.filter(c => !q || norm(c.name).indexOf(n) >= 0 || (d && digits(c.phone).indexOf(d) >= 0))
    .sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  if (!list.length) { box.innerHTML = '<div class="empty">مفيش عميلات.</div>'; return; }
  box.innerHTML = list.map(c => {
    const her = DB.orders.filter(o => o.customerId === c.id);
    const spent = her.reduce((a, o) => a + total(o), 0);
    return '<a class="ocard" href="#/customer/' + c.id + '" onclick="showCustomer(event,\'' + c.id + '\')">' +
      '<div class="top"><span class="who">' + esc(c.name) + '</span><span class="when"><bdi dir="ltr">' + esc(c.phone || '') + '</bdi></span></div>' +
      '<div class="bot"><span class="pill">' + her.length + ' أوردر</span><span class="tot" style="font-size:13px">' + money(spent) + '</span></div></a>';
  }).join('');
}
function showCustomer(ev, id) {
  ev.preventDefault();
  const c = custOf(id);
  if (!c) return;
  const her = DB.orders.filter(o => o.customerId === id).sort((a, b) => new Date(b.date) - new Date(a.date));
  let h = '<h3>' + esc(c.name) + '</h3>';
  h += her.map(o => '<button class="opt" onclick="closeSheet();go(\'#/order/' + o.id + '\')">' +
    '<span class="av">' + num(total(o)) + '</span><span style="flex:1"><b style="display:block;font-size:13px">' + esc(itemsText(o) || 'أوردر') + '</b>' +
    '<span class="small muted">' + fmtDate(o.date) + ' • ' + esc(supOf(o.supplierId).name) + '</span></span>' + statusPill(o.status) + '</button>').join('');
  if (!her.length) h += '<div class="empty">مفيش أوردرات.</div>';
  sheet(h);
}
