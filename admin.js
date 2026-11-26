// Private stats page for the owner: /admin?key=YOUR_ADMIN_KEY
// Shows counts only, plus a short recent-activity list with masked phone numbers.
import crypto from 'node:crypto';
import { config } from './config.js';
import { listSessions } from './store.js';
import fs from 'node:fs';
import path from 'node:path';

const LANG = { en: 'English', zu: 'isiZulu', xh: 'isiXhosa', st: 'Sesotho' };
const STEP = {
  start: 'Said hi', language: 'Choosing language', consent: 'Read welcome', name: 'Name', phoneConfirm: 'Phone', phone: 'Phone',
  email: 'Email', nationality: 'Nationality', nationalityOther: 'Nationality', idNumber: 'ID number', idOther: 'ID number',
  location: 'Area', target: 'Job wanted', eduLevel: 'Education level', eduSchool: 'Schools', eduSchoolNext: 'Schools',
  eduMore: 'Schools', subjects: 'School subjects', expAsk: 'Work experience', expRole: 'Work experience', expRoleNext: 'Work experience',
  expWhere: 'Work experience', expDuties: 'Work experience', expMore: 'Work experience', skills: 'Skills', achievements: 'Achievements',
  certificates: 'Certificates', interests: 'Interests', languages: 'Languages', licence: 'Licence', pdp: 'Licence',
  transport: 'Transport & shifts', shifts: 'Transport & shifts', relocate: 'Transport & shifts', availability: 'Availability',
  references: 'References', done: 'CV finished', editMenu: 'Editing', jobTarget: 'New job version', letterJob: 'Cover letter', letterAd: 'Cover letter',
};

function keyOk(given) {
  if (!config.adminKey || !given) return false;
  const a = Buffer.from(String(given));
  const b = Buffer.from(config.adminKey);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const mask = (id) => {
  const d = String(id).replace(/\D/g, '');
  return d.length > 6 ? `+${d.slice(0, 4)} *** ${d.slice(-4)}` : 'web user';
};
const esc = (x) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const when = (iso) =>
  iso ? new Date(iso).toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';

export async function adminPage(req, res) {
  if (!config.adminKey) return res.status(404).send('Not found');
  if (!keyOk(req.query.key)) return res.status(403).send('Wrong or missing key.');

  const all = (await listSessions()).filter((s) => s && s.userId && s.userId !== '__settings__');
  const now = Date.now();
  const since = (iso, days) => iso && now - new Date(iso).getTime() < days * 864e5;
  const finished = all.filter((s) => s.cv);
  const stat = {
    users: all.length,
    newToday: all.filter((s) => since(s.createdAt, 1)).length,
    new7: all.filter((s) => since(s.createdAt, 7)).length,
    cvs: finished.length,
    cvsToday: finished.filter((s) => since(s.firstCvAt || s.createdAt, 1)).length,
    cvs7: finished.filter((s) => since(s.firstCvAt || s.createdAt, 7)).length,
    paid: all.filter((s) => s.paid).length,
    letters: all.reduce((n, s) => n + (s.letterCount || (s.letter ? 1 : 0)), 0),
    versions: finished.reduce((n, s) => n + Math.max(0, (s.cvCount || 1) - 1), 0),
    active24: all.filter((s) => since(s.updatedAt, 1)).length,
  };
  // Headline numbers come from the running totals, which never go down when someone deletes their data.
  const { getTotals } = await import('./settings.js');
  const T = await getTotals();
  stat.stored = stat.users;
  stat.users = Math.max(T.started || 0, stat.users);
  stat.cvs = Math.max(T.cvs || 0, stat.cvs);
  stat.paid = Math.max(T.paid || 0, stat.paid);
  stat.letters = Math.max(T.letters || 0, stat.letters);
  stat.versions = Math.max(T.versions || 0, stat.versions);
  stat.invited = Math.max(T.invited || 0, all.filter((s) => s.referredBy).length);
  stat.invitedPaid = Math.max(T.invitedPaid || 0, all.filter((s) => s.referralCounted).length);
  stat.rate = stat.users ? Math.round((stat.cvs / stat.users) * 100) : 0;
  stat.revenue = Math.max(T.revenue || 0, all.reduce((n, s) => n + (s.totalPaid || 0), 0)).toFixed(2);

  const count = (list, f) => list.reduce((m, s) => ((m[f(s)] = (m[f(s)] || 0) + 1), m), {});
  const byLang = count(all, (s) => LANG[s.lang] || 'Not chosen yet');
  const stuck = count(all.filter((s) => !s.cv), (s) => STEP[s.step] || s.step);
  const table = (obj) =>
    Object.entries(obj).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${v}</td></tr>`).join('') || '<tr><td>None yet</td><td></td></tr>';
  const recent = all.slice().sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, 25)
    .map((s) => `<tr><td>${esc(mask(s.userId))}</td><td>${esc((s.data?.name || '').split(' ')[0])}</td><td>${esc(STEP[s.step] || s.step)}${s.paid ? ' 💰' : ''}</td><td>${esc(when(s.updatedAt))}</td></tr>`).join('');

  const card = (label, value, sub = '') => `<div class="card"><div class="v">${value}</div><div class="l">${label}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div>`;
  res.set('Cache-Control', 'no-store').send(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>CV Bot – Stats</title><style>
body{font-family:system-ui,sans-serif;margin:0;background:#F1F4F8;color:#1F2328}
header{background:#1F3A5F;color:#fff;padding:18px 20px;border-bottom:4px solid #E8A317}
header h1{margin:0;font-size:20px}header p{margin:4px 0 0;color:#DCE4EE;font-size:13px}
main{max-width:760px;margin:0 auto;padding:16px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.card{background:#fff;border-radius:10px;padding:14px;box-shadow:0 1px 2px #0001}
.v{font-size:28px;font-weight:700;color:#1F3A5F}.l{font-size:13px;color:#5B6573;margin-top:2px}.s{font-size:12px;color:#E8A317;margin-top:4px;font-weight:600}
h2{font-size:15px;color:#1F3A5F;margin:22px 0 8px;text-transform:uppercase;letter-spacing:1px}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:10px;overflow:hidden;font-size:14px}
td{padding:8px 12px;border-bottom:1px solid #EEF1F5}.n{text-align:right;font-weight:600}
.note{font-size:12px;color:#5B6573;margin-top:16px}</style></head><body>
<header><h1>CV Bot – Stats</h1><p>Updated ${esc(when(new Date().toISOString()))} · refresh the page for the latest numbers</p></header><main>
<div class="grid">
${card('People who messaged', stat.users, `+${stat.newToday} today · +${stat.new7} this week`)}
${card('CVs finished', stat.cvs, `+${stat.cvsToday} today · +${stat.cvs7} this week`)}
${card('Finish rate', stat.rate + '%', 'of people who started')}
${card('Paid', stat.paid, `R${stat.revenue}${config.paymentMode === 'mock' ? ' (test payments)' : ''}`)}
${card('Cover letters', stat.letters)}
${card('Joined via a friend', stat.invited, `${stat.invitedPaid} of them paid`)}
${card('Extra job versions', stat.versions)}
${card('Active last 24h', stat.active24)}
</div>
<h2>Language chosen</h2><table>${table(byLang)}</table>
<h2>Where unfinished people stopped</h2><table>${table(stuck)}</table>
<h2>Recent activity</h2><table><tr><td><b>Number</b></td><td><b>Name</b></td><td><b>Stage</b></td><td><b>Last message</b></td></tr>${recent || '<tr><td>No one yet</td></tr>'}</table>
<p class="note">The big numbers are all-time totals: they never go down, even when someone replies DELETE. "Today / this week", languages and recent activity only include chats still saved (${stat.stored} right now). Phone numbers are partly hidden for privacy.</p>
</main></body></html>`);
}

// One-off owner action: set the WhatsApp profile photo to cv-bot-logo.jpg.
// /admin/profile-photo?key=ADMIN_KEY  (uses the Meta token already saved on the server)
export async function setProfilePhoto(req, res) {
  if (!config.adminKey) return res.status(404).send('Not found');
  if (!keyOk(req.query.key)) return res.status(403).send('Wrong or missing key.');
  const m = config.meta;
  const graph = (p) => `${m.graphBase}/${m.graphVersion}/${p}`;
  const steps = [];
  try {
    const file = fs.readFileSync(path.resolve('cv-bot-logo.jpg'));
    // 1. start an upload session
    let r = await fetch(graph(`${m.appId}/uploads?file_name=cv-bot-logo.jpg&file_length=${file.length}&file_type=image/jpeg`), {
      method: 'POST',
      headers: { Authorization: `Bearer ${m.token}` },
    });
    let j = await r.json();
    if (!r.ok) throw new Error('Start upload: ' + (j.error?.message || r.status));
    steps.push('Upload session started');
    // 2. send the picture
    r = await fetch(graph(j.id), { method: 'POST', headers: { Authorization: `OAuth ${m.token}`, file_offset: '0' }, body: file });
    j = await r.json();
    if (!r.ok || !j.h) throw new Error('Upload picture: ' + (j.error?.message || r.status));
    steps.push('Picture uploaded');
    // 3. set it as the profile photo
    r = await fetch(graph(`${m.phoneNumberId}/whatsapp_business_profile`), {
      method: 'POST',
      headers: { Authorization: `Bearer ${m.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', profile_picture_handle: j.h }),
    });
    j = await r.json();
    if (!r.ok) throw new Error('Set profile photo: ' + (j.error?.message || r.status));
    steps.push('Profile photo set ✅');
    console.log('WhatsApp profile photo updated');
    res.send(`<h2>Done</h2><p>${steps.join('<br>')}</p><p>It can take a few minutes to show on phones.</p>`);
  } catch (err) {
    console.error('Profile photo error:', err.message);
    res.status(500).send(`<h2>Could not set the photo</h2><p>${steps.join('<br>')}</p><p>${esc(err.message)}</p>`);
  }
}

// One-off owner action: set the WhatsApp profile "About" line and description.
// /admin/profile-text?key=ADMIN_KEY
export const PROFILE = {
  about: 'Your professional CV on WhatsApp. English, isiZulu, isiXhosa, Sesotho. Send HI to start.',
  description:
    'CV Bot helps South African job seekers create a professional one-page CV right here on WhatsApp. ' +
    'Answer a few short questions in English, isiZulu, isiXhosa or Sesotho and get a polished CV in English, ' +
    'plus cover letters for the jobs you apply for. Founded by Samkele Mlangeni. Send HI to start.',
  vertical: 'PROF_SERVICES',
};

export async function setProfileText(req, res) {
  if (!config.adminKey) return res.status(404).send('Not found');
  if (!keyOk(req.query.key)) return res.status(403).send('Wrong or missing key.');
  const m = config.meta;
  try {
    const r = await fetch(`${m.graphBase}/${m.graphVersion}/${m.phoneNumberId}/whatsapp_business_profile`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${m.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        about: PROFILE.about,
        description: PROFILE.description,
        vertical: PROFILE.vertical,
        websites: [`${config.baseUrl}/privacy`],
      }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error?.message || String(r.status));
    console.log('WhatsApp profile text updated');
    res.send(`<h2>Done ✅</h2><p><b>About:</b> ${esc(PROFILE.about)}</p><p><b>Description:</b> ${esc(PROFILE.description)}</p>`);
  } catch (err) {
    console.error('Profile text error:', err.message);
    res.status(500).send(`<h2>Could not update the profile</h2><p>${esc(err.message)}</p>`);
  }
}

// One-off quality check: 3 messy sample interviews -> Claude -> results on one page.
// /admin/ai-test?key=ADMIN_KEY   (about R1–R2 of API credit per run; limited to once every 10 minutes)
const SAMPLES = [
  {
    label: 'isiZulu answers + spelling mistakes',
    lang: 'zu', name: 'Sipho Dube', phone: '083 444 5555', location: 'Soweto, Joburg', nationality: 'South African',
    target: 'umsebenzi wokuqapha (security)', educationLevel: 'Matric (Grade 12)',
    education: ['morris isacson high, matrick, 2020'], subjects: 'maths lit, english, life science',
    experience: [{ role: 'unogada', where: 'fidelity maponya mall kusukela ngo 2024', duties: 'ngiqapha umnyango ngibhale izivakashi ngihambe ngizungeza isitolo ebusuku' },
                 { role: 'packer', where: 'pick and pay soweto 2022 kuya ku 2023', duties: 'ngangipakisha izinto zamakhasimende' }],
    skills: 'ukuqapha, ukukhuluma nabantu, computer kancane', achievements: '', certificates: 'psira c, first aid',
    interests: 'ngiqeqesha abantwana ibhola', languages: 'isizulu, english, sesotho', licence: 'Code 10', pdp: 'yes',
    ownTransport: 'no', shiftWork: 'yes', relocate: 'yes', availability: 'manje', references: 'mr khumalo supervisor 0728881212',
  },
  {
    label: 'Sesotho answers, few details',
    lang: 'st', name: 'Lerato Mokoena', phone: '072 123 4567', location: 'Thembisa', nationality: 'South African',
    target: 'mosebetsi wa ho hlwekisa', educationLevel: 'Grade 10–11', education: ['Thuto ke Lesedi High, kereiti ya 11, 2019'],
    subjects: '', experience: [{ role: 'ke ne ke hlwekisa', where: 'ofising e Kempton 2021', duties: 'ke ne ke hlwekisa ofisi, ke hlatswa dijana, ke ntsha matlakala' }],
    skills: 'ho hlwekisa, ho pheha', achievements: '', certificates: '', interests: '', languages: 'sesotho, isizulu',
    licence: '', ownTransport: 'no', shiftWork: 'yes', relocate: 'no', availability: 'hang-hang', references: '',
  },
  {
    label: 'English with bad spelling, slang and one nonsense answer',
    lang: 'en', name: 'Thandiwe Nkosi', phone: '061 222 3333', location: 'tembisa', nationality: 'South African',
    target: 'cashier or anything in retail', educationLevel: 'Matric (Grade 12)', education: ['tembisa hi skool matric 2021', 'tvet colege ekurhuleni n4 busness still studying'],
    subjects: 'accountin 60, english 70, maths lit',
    experience: [{ role: 'casheer', where: 'shop rite tembisa 2023 - 2024', duties: 'i was doing till, helping custmers, counting money at end of shift, packing shelfs wen its quite' }],
    skills: 'customer service, cash, being on time, asdfgh, excel abit', achievements: 'employe of the month june 2024',
    certificates: 'firstaid level 1', interests: 'lol', languages: 'english zulu sotho', licence: '', ownTransport: 'no',
    shiftWork: 'yes', relocate: 'no', availability: 'from 1st december', references: 'mr s dlamini my supervisor at shoprite 0825551234 s.dlamini@gmail.com',
  },
];
let lastAiTest = 0;
let lastAiTestHtml = '';

export async function aiTestPage(req, res) {
  if (!config.adminKey) return res.status(404).send('Not found');
  if (!keyOk(req.query.key)) return res.status(403).send('Wrong or missing key.');
  if (!config.anthropicKey) return res.send('The Claude API key is not set on the server.');
  // Within 10 minutes of a run, show the saved results instead of paying for a new run.
  if (Date.now() - lastAiTest < 10 * 60 * 1000) {
    return res.send(lastAiTestHtml || 'A test is running right now. Refresh in a minute.');
  }
  lastAiTest = Date.now();
  const { polishCv } = await import('./ai.js');
  const sections = [];
  for (const sample of SAMPLES) {
    const { label, ...d } = sample;
    const cv = await polishCv(d);
    const li = (xs) => (xs || []).map((x) => `<li>${esc(typeof x === 'string' ? x : JSON.stringify(x))}</li>`).join('');
    sections.push(`<section><h2>${esc(label)}</h2>
<p class="${cv.aiPolished ? 'ok' : 'bad'}">${cv.aiPolished ? '✅ Written by Claude' : '❌ Claude failed – basic template used'} · ${cv.skills.length} skills</p>
<p><b>Target:</b> ${esc(cv.target || '(general CV)')}</p><p><b>Summary:</b> ${esc(cv.summary)}</p>
<p><b>Experience:</b></p><ul>${(cv.experience || []).map((j) => `<li><b>${esc(j.title)}</b> – ${esc(j.employer)} (${esc(j.period)})<ul>${li(j.bullets)}</ul></li>`).join('')}</ul>
<p><b>Education:</b></p><ul>${li((cv.education?.entries || []).map((e) => `${e.institution} – ${e.qualification} – ${e.year}`))}</ul>
<p><b>School subjects:</b> ${esc(cv.schoolSubjects || '–')}</p>
<p><b>Skills:</b> ${esc((cv.skills || []).join(', '))}</p>
<p><b>Certificates:</b> ${esc((cv.certificates || []).join(', ') || '–')}</p>
<p><b>Achievements:</b> ${esc((cv.achievements || []).join(' | ') || '–')}</p>
<p><b>Interests:</b> ${esc((cv.interests || []).join(' | ') || '–')}</p>
<p><b>Languages:</b> ${esc((cv.languages || []).join(', '))} · <b>Availability:</b> ${esc(cv.availability)}</p>
<p><b>References:</b> ${esc((cv.references || []).map((r) => [r.name, r.relationship, r.phone, r.email].filter(Boolean).join(', ')).join(' | ') || 'Available on request')}</p></section>`);
  }
  lastAiTestHtml = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>CV Bot – AI check</title><style>body{font-family:system-ui,sans-serif;max-width:760px;margin:0 auto;padding:16px;color:#1F2328}
h1{color:#1F3A5F}section{background:#F1F4F8;border-radius:10px;padding:4px 16px 12px;margin:14px 0}h2{font-size:16px;color:#1F3A5F}
.ok{color:#1a7f37;font-weight:600}.bad{color:#cf222e;font-weight:600}li{margin:3px 0}</style></head><body>
<h1>AI check – 3 messy sample CVs</h1><p>Each sample was written in a deliberately messy way. Check that everything below is in proper English, spelling is fixed, nonsense (like "asdfgh" and "lol") was left out, and skills are not padded.</p>
${sections.join('')}</body></html>`;
  res.set('Cache-Control', 'no-store').send(lastAiTestHtml);
}

// ---------------- On/off switch: /admin/switch?key=ADMIN_KEY ----------------
// Buttons: open to everyone / testing only; add or remove tester numbers.
export async function switchPage(req, res) {
  if (!config.adminKey) return res.status(404).send('Not found');
  if (!keyOk(req.query.key)) return res.status(403).send('Wrong or missing key.');
  const { getSettings, saveSettings, normalNumber } = await import('./settings.js');
  let st = await getSettings();
  let note = '';
  if (req.query.set === 'on') { st = await saveSettings({ open: true }); note = '✅ CV Bot is now OPEN to everyone.'; }
  if (req.query.set === 'off') { st = await saveSettings({ open: false }); note = '🔒 CV Bot is now in TESTING MODE: only testers can use it.'; }
  if (req.query.add) {
    const n = normalNumber(req.query.add);
    if (n.length < 9) note = '⚠️ That phone number looks wrong.';
    else { st = await saveSettings({ testers: [...st.testers, n] }); note = `✅ Added tester ${esc(req.query.add)}.`; }
  }
  if (req.query.remove) { st = await saveSettings({ testers: st.testers.filter((t) => t !== normalNumber(req.query.remove)) }); note = 'Removed tester.'; }
  if (note) console.log('Owner switch:', note.replace(/<[^>]+>/g, ''));
  const k = encodeURIComponent(req.query.key);
  const show = (n) => (n.startsWith('27') ? '0' + n.slice(2, 4) + ' ' + n.slice(4, 7) + ' ' + n.slice(7) : n);
  res.set('Cache-Control', 'no-store').send(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>CV Bot – On/Off</title><style>
body{font-family:system-ui,sans-serif;margin:0;background:#F1F4F8;color:#1F2328}header{background:#1F3A5F;color:#fff;padding:18px 20px;border-bottom:4px solid #E8A317}
header h1{margin:0;font-size:20px}main{max-width:520px;margin:0 auto;padding:16px}
.status{border-radius:12px;padding:18px;font-size:20px;font-weight:700;text-align:center;margin-bottom:14px}
.on{background:#d9fdd3;color:#1a7f37}.off{background:#fff3cd;color:#8a5a00}
.btn{display:block;text-align:center;padding:16px;border-radius:12px;font-size:18px;font-weight:700;text-decoration:none;margin:10px 0}
.go{background:#25D366;color:#fff}.stop{background:#1F3A5F;color:#fff}
.card{background:#fff;border-radius:12px;padding:14px 16px;margin-top:16px}li{margin:6px 0}
input{font-size:17px;padding:10px;border:1px solid #ccd;border-radius:8px;width:60%}button{font-size:17px;padding:10px 14px;border:0;border-radius:8px;background:#E8A317;font-weight:700}
.note{background:#fff;border-left:4px solid #E8A317;padding:10px 12px;margin-bottom:12px}small{color:#5B6573}</style></head><body>
<header><h1>CV Bot – On/Off switch</h1></header><main>
${note ? `<div class="note">${note}</div>` : ''}
<div class="status ${st.open ? 'on' : 'off'}">${st.open ? '🟢 OPEN to everyone' : '🔒 TESTING MODE – testers only'}</div>
${st.open
    ? `<a class="btn stop" href="?key=${k}&set=off">🔒 Switch to testing mode (testers only)</a>`
    : `<a class="btn go" href="?key=${k}&set=on">🟢 Open CV Bot to everyone</a>`}
<div class="card"><b>Testers</b> <small>(can always use the bot, even in testing mode)</small>
<ul>${st.testers.map((n) => `<li>${esc(show(n))} &nbsp;<a href="?key=${k}&remove=${n}">remove</a></li>`).join('') || '<li><small>No testers yet</small></li>'}</ul>
<form method="get"><input type="hidden" name="key" value="${esc(req.query.key)}"><input name="add" placeholder="e.g. 072 123 4567" inputmode="tel"> <button>Add</button></form></div>
<p><small>In testing mode, everyone else gets: "CV Bot isn't open to the public yet… launching very soon". DELETE always works for everyone.</small></p>
</main></body></html>`);
}
