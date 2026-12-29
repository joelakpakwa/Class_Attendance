const ADMIN_PASSWORD = 'beautiful';
const TZ = 'Africa/Lagos';
const CODE_MINUTES = 10;

const TABS = {
  Students:   ['Matric', 'Name', 'Salt', 'PinHash', 'Seat'],
  Seats:      ['SeatNumber'],
  Requests:   ['Id', 'Matric', 'ClassDate', 'Reason', 'Status'],
  Attendance: ['Time', 'ClassDate', 'Matric', 'Name', 'Seat'],
  Classes:    ['ClassDate']
};

function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(TABS).forEach(name => {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) sh.appendRow(TABS[name]);
    sh.getRange('A:E').setNumberFormat('@');
  });
  PropertiesService.getScriptProperties().setProperty('admin', ADMIN_PASSWORD);
}

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Class attendance')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function api(action, d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    if (action === 'register') return register_(d);
    if (action.indexOf('admin') === 0) return admin_(action, d);
    const s = login_(d);
    if (action === 'claim') claim_(s, d.seat);
    if (action === 'request') {
      need_(d.date >= today_(), 'Choose today or a future date.');
      need_(d.reason && d.reason.trim().length >= 10, 'Give a fuller reason.');
      add_('Requests', [Utilities.getUuid(), s.Matric, d.date, d.reason.trim().slice(0, 500), 'Pending']);
    }
    if (action === 'sign') sign_(s, d);
    const me = find_('Students', 'Matric', s.Matric);
    return {
      name: me.Name, seat: me.Seat,
      requests: rows_('Requests').filter(r => r.Matric === me.Matric)
        .map(r => ({ date: r.ClassDate, reason: r.Reason, status: r.Status }))
    };
  } finally {
    lock.releaseLock();
  }
}

function register_(d) {
  const matric = String(d.matric || '').trim().toUpperCase();
  const name = String(d.name || '').trim();
  need_(matric && name, 'Enter your name and matric number.');
  need_(/^\d{6}$/.test(d.pin), 'Your PIN must be 6 digits.');
  need_(!find_('Students', 'Matric', matric), 'That matric number already has an account.');
  const salt = Utilities.getUuid();
  add_('Students', [matric, name, salt, hash_(salt, d.pin), '']);
  return { ok: true };
}

function login_(d) {
  const matric = String(d.matric || '').trim().toUpperCase();
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('f' + matric) || 0);
  need_(fails < 5, 'Too many wrong tries. Wait 10 minutes.');
  const s = find_('Students', 'Matric', matric);
  if (!s || s.PinHash !== hash_(s.Salt, d.pin)) {
    cache.put('f' + matric, String(fails + 1), 600);
    throw new Error('Wrong matric number or PIN.');
  }
  return s;
}

function claim_(s, seat) {
  seat = String(seat || '').trim().toUpperCase();
  need_(!s.Seat, 'You already have a seat number.');
  need_(rows_('Seats').some(r => r.SeatNumber.trim().toUpperCase() === seat), 'That seat number was not issued.');
  need_(!find_('Students', 'Seat', seat), 'That seat number belongs to someone else.');
  set_('Students', s.row, 'Seat', seat);
}

function sign_(s, d) {
  const open = session_();
  need_(open, 'Attendance is closed.');
  need_(s.Seat && s.Seat === String(d.seat).trim().toUpperCase(), 'That is not your seat number.');
  need_(String(d.code).trim() === open.code, 'Wrong class code.');
  add_('Attendance', [new Date().toISOString(), open.date, s.Matric, s.Name, s.Seat]);
}

function admin_(action, d) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('adminFails') || 0);
  need_(fails < 10, 'Too many wrong tries. Wait 10 minutes.');
  const props = PropertiesService.getScriptProperties();
  if (d.password !== props.getProperty('admin')) {
    cache.put('adminFails', String(fails + 1), 600);
    throw new Error('Wrong password.');
  }
  if (action === 'adminOpen') {
    const open = { date: today_(), code: String(Math.floor(1000 + Math.random() * 9000)),
                   ends: Date.now() + CODE_MINUTES * 60000 };
    props.setProperty('session', JSON.stringify(open));
    if (!find_('Classes', 'ClassDate', open.date)) add_('Classes', [open.date]);
  }
  if (action === 'adminClose') props.deleteProperty('session');
  if (action === 'adminDecide') {
    const r = find_('Requests', 'Id', d.id);
    need_(r && ['Approved', 'Rejected'].indexOf(d.status) > -1, 'Request not found.');
    set_('Requests', r.row, 'Status', d.status);
  }
  const date = d.date || today_();
  const students = rows_('Students');
  const names = {};
  students.forEach(s => names[s.Matric] = s.Name);
  const present = rows_('Attendance').filter(a => a.ClassDate === date).map(a => a.Matric);
  const requests = rows_('Requests');
  const held = !!find_('Classes', 'ClassDate', date);
  return {
    session: session_(), date: date,
    pending: requests.filter(r => r.Status === 'Pending')
      .map(r => ({ id: r.Id, name: names[r.Matric], matric: r.Matric, date: r.ClassDate, reason: r.Reason })),
    register: !held ? [] : students.map(s => ({
      matric: s.Matric, name: s.Name, seat: s.Seat,
      status: present.indexOf(s.Matric) > -1 ? 'Present'
        : requests.some(r => r.Matric === s.Matric && r.ClassDate === date && r.Status === 'Approved') ? 'Excused'
        : 'Absent'
    }))
  };
}

function session_() {
  const s = JSON.parse(PropertiesService.getScriptProperties().getProperty('session') || 'null');
  return s && Date.now() < s.ends ? s : null;
}
function today_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function need_(ok, msg) { if (!ok) throw new Error(msg); }
function hash_(salt, pin) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + pin));
}
function sheet_(name) { return SpreadsheetApp.getActive().getSheetByName(name); }
function rows_(name) {
  const values = sheet_(name).getDataRange().getDisplayValues();
  const head = values.shift();
  return values.map((v, i) => {
    const o = { row: i + 2 };
    head.forEach((h, j) => o[h] = v[j]);
    return o;
  });
}
function find_(tab, key, value) { return rows_(tab).find(r => r[key] === value); }
// A leading apostrophe stores input as plain text, never as a formula
function add_(tab, values) { sheet_(tab).appendRow(values.map(v => "'" + v)); }
function set_(tab, row, key, value) {
  sheet_(tab).getRange(row, TABS[tab].indexOf(key) + 1).setValue("'" + value);
}
