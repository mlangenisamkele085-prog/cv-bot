import express from 'express';
import './logfile.js';
import path from 'node:path';
import { config } from './config.js';
import { handleMessage } from './flow.js';
import { t } from './i18n.js';
import { priceFor, creditInviter } from './referrals.js';
import { loadByToken, peekSession, updateSession, storageName, purgeOldSessions, listSessions } from './store.js';
import { bump, seedTotals, getSettings } from './settings.js';
import { renderPdf, renderLetterPdf } from './pdf.js';
import { adminPage, setProfilePhoto, setProfileText, aiTestPage, switchPage } from './admin.js';
import { pdfUrl, verifyPayfastItn } from './payments.js';
import { twilioWebhook, sendWhatsApp, whatsappEnabled } from './whatsapp.js';
import { metaVerify, metaWebhook, sendMeta, metaEnabled } from './meta.js';

const app = express();
app.use(
  express.urlencoded({
    extended: false,
    verify: (req, _res, buf) => {
      req.rawBody = buf.toString('utf8'); // PayFast signature needs the exact body
    },
  })
);
app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf.toString('utf8'); // Meta signature check needs the exact body
    },
  })
);

// Learn our public address from incoming requests (ngrok / Cloudflare tunnel / hosting),
// so BASE_URL doesn't need updating every time the tunnel link changes.
app.set('trust proxy', true);
app.use((req, _res, next) => {
  const host = req.get('host') || '';
  if (host && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) {
    const url = `${req.protocol}://${host}`;
    if (url !== config.baseUrl) {
      config.baseUrl = url;
      console.log('Public address:', url);
    }
  }
  next();
});
app.use(express.static(path.resolve('public')));

// --- Local test chat (same engine as WhatsApp) ---
app.post('/api/chat', async (req, res) => {
  const { userId, text } = req.body || {};
  if (!userId) return res.status(400).json({ error: 'userId required' });
  try {
    const id = `web:${String(userId).slice(0, 64)}`;
    const replies = await handleMessage(id, text, { channel: 'web' });
    const s = peekSession(id);
    res.json({ replies: replies.map((r) => ({ text: r.text, pdfUrl: r.pdf && s ? pdfUrl(s) : null })) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ replies: [{ text: 'Sorry, something went wrong. Please try again.' }] });
  }
});

// --- WhatsApp (Meta Cloud API) ---
app.get('/meta', metaVerify);
app.post('/meta', metaWebhook);

// --- WhatsApp (Twilio) ---
app.post('/whatsapp', twilioWebhook);

// --- Cover letter download (only once the CV is paid for, or in free mode) ---
app.get('/letter/:file', async (req, res) => {
  try {
    const s = await loadByToken(req.params.file.replace(/\.pdf$/, ''));
    if (!s?.letter || !s.cv) return res.status(404).send('Letter not found.');
    if (!s.paid && config.paymentMode !== 'free') return res.status(402).send('Payment required.');
    const name = (s.data.name || 'Letter').replace(/[^\w ]/g, '').replace(/ /g, '_');
    const pdf = await renderLetterPdf(s.cv, s.letter);
    res.type('application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="Cover_Letter_${name}.pdf"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(pdf);
  } catch (err) {
    console.error('Letter download error:', err);
    res.status(500).send('Could not load your letter. Please try again.');
  }
});

// --- CV download (only once paid, or in free mode) ---
app.get('/cv/:file', async (req, res) => {
  try {
    const s = await loadByToken(req.params.file.replace(/\.pdf$/, ''));
    if (!s?.cv) return res.status(404).send('CV not found.');
    if (!s.paid && config.paymentMode !== 'free') return res.status(402).send('Payment required.');
    const name = (s.data.name || 'CV').replace(/[^\w ]/g, '').replace(/ /g, '_');
    const pdf = await renderPdf(s.cv);
    res.type('application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="CV_${name}.pdf"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(pdf);
  } catch (err) {
    console.error('CV download error:', err);
    res.status(500).send('Could not load your CV. Please try again.');
  }
});

const FREE_DAYS = 30;
async function markPaid(s) {
  // Already paid and still inside the 30 days: nothing to do. Otherwise this payment starts a new 30 days.
  if (s.paid && s.paidAt && Date.now() - new Date(s.paidAt).getTime() < FREE_DAYS * 864e5 && !s.renewing) return;
  s.paidAmount = Number(priceFor(s)); // what they were charged (R30, R25, or less with credit)
  s.totalPaid = (s.totalPaid || 0) + s.paidAmount;
  bump({ paid: 1, revenue: s.paidAmount });
  if (s.credit) s.credit = 0; // a referral credit is used up by this payment
  s.paid = true;
  s.paidAt = new Date().toISOString();
  delete s.renewing;
  s.majorEdits = [];
  await updateSession(s);
  const paidMsg = [{ text: t(s.lang, 'paid') + '\n\n' + t(s.lang, 'paid30'), pdf: true }];
  if (s.channel === 'whatsapp') await sendWhatsApp(s.userId, paidMsg, s);
  if (s.channel === 'meta') await sendMeta(s.userId.replace(/^wa:/, ''), paidMsg, s);
  // Invite-a-friend: tell the person who invited them (may not arrive if they haven't chatted in 24h; that's fine).
  try {
    const r = await creditInviter(s);
    await updateSession(s);
    if (r) {
      const [owner, key, vars] = r;
      if (owner.channel === 'meta') await sendMeta(owner.userId.replace(/^wa:/, ''), [{ text: t(owner.lang, key, vars) }], owner);
    }
  } catch (err) {
    console.warn('Referral update failed:', err.message);
  }
}

// --- Mock payments (testing only) ---
app.get('/pay/mock/:token', async (req, res) => {
  if (config.paymentMode !== 'mock') return res.status(404).send('Not available.');
  const s = await loadByToken(req.params.token);
  if (!s) return res.status(404).send('Not found.');
  await markPaid(s);
  res.send(page('Payment received (test)', `<p>This was a <b>test payment</b>. No money moved.</p>
    <p><a class="btn" href="${pdfUrl(s)}">Download your CV</a></p>`));
});

// --- PayFast ITN ---
app.post('/payfast/notify', async (req, res) => {
  res.sendStatus(200); // PayFast needs a quick 200
  try {
    const result = await verifyPayfastItn(req.rawBody || '');
    if (!result.ok) return console.warn('PayFast ITN rejected:', result.reason);
    const s = await loadByToken(result.token);
    if (!s) return;
    if (Math.abs(result.amount - Number(priceFor(s))) > 0.01) return console.warn('PayFast ITN rejected: amount mismatch');
    await markPaid(s);
  } catch (err) {
    console.error('PayFast ITN error:', err);
  }
});

app.get('/pay/thanks', (_req, res) =>
  res.send(page('Thank you!', '<p>Your payment is being confirmed. Your CV will arrive on WhatsApp in a moment.</p>'))
);
app.get('/pay/cancelled', (_req, res) =>
  res.send(page('Payment cancelled', '<p>No money was taken. Go back to WhatsApp and reply <b>CV</b> to get the link again.</p>'))
);

// Public privacy policy (Meta requires one before the app can be published).
// Keep-alive: touches the database so Supabase's free plan doesn't pause it.
app.get('/health', async (_req, res) => {
  try { await getSettings(); res.send('ok'); } catch (e) { res.status(500).send('db error'); }
});

app.get('/privacy', (_req, res) =>
  res.send(
    page(
      'CVuma – Privacy Policy',
      `<p><b>Last updated:</b> 25 November 2026</p>
<p>CVuma is a WhatsApp service, founded by Samkele Mlangeni, that helps job seekers in South Africa create a CV. This notice explains how we handle your personal information under the Protection of Personal Information Act (POPIA).</p>
<h2>Who is responsible</h2>
<p>The responsible party and Information Officer is <b>Samkele Mlangeni</b> (CVuma), Johannesburg, South Africa. You can reach us by phoning <b>079 522 1113</b> (normal phone calls only; WhatsApp calls to this number are not answered), or by email at <b>help.cvbot@gmail.com</b>.</p>
<h2>What we collect</h2>
<p>Only what you send us in the chat: your name, phone number, email (optional), nationality, ID or passport number (optional), area, the job you want, schools, school subjects and qualifications, certificates and licences, work experience, skills, achievements, free-time interests, languages, driver's licence, transport and working-hours preferences, availability, and the names and contact details of references you choose to give. If you give a South African ID number, your date of birth is read from it for your CV. Please only give a reference's details if they have agreed to be your reference.</p>
<h2>How we use it</h2>
<p>Only to write your CV and send it back to you, and to let you update it. We do not sell your information or use it for advertising.</p>
<h2>Who sees it</h2>
<p>Your answers may be processed by service providers we use to run CVuma: Meta (WhatsApp), an AI provider that helps word your CV (Anthropic), our hosting and database providers, and a payment provider if you pay. They only receive what is needed for that task. Some of these providers store data outside South Africa, with safeguards required by POPIA.</p>
<h2>How long we keep it</h2>
<p>Your details and CV are <b>automatically deleted 6 months after your last message</b>, so you can come back and update your CV in the meantime. You can also reply <b>DELETE</b> in the WhatsApp chat at any time and everything is erased straight away.</p>
<h2>Your rights</h2>
<p>Under POPIA you can ask what we hold about you, ask us to correct it (reply <b>EDIT</b> in the chat), or ask us to delete it (reply <b>DELETE</b>). You may also complain to the Information Regulator of South Africa (inforegulator.org.za).</p>`
    )
  )
);

app.get('/health', (_req, res) => res.json({ ok: true }));

// Owner action: set the WhatsApp profile photo (needs ADMIN_KEY)
app.get('/admin/profile-photo', (req, res) => setProfilePhoto(req, res));
app.get('/admin/profile-text', (req, res) => setProfileText(req, res));
app.get('/admin/switch', (req, res) =>
  switchPage(req, res).catch((err) => {
    console.error('Switch page error:', err.message);
    res.status(500).send('Could not load the switch.');
  })
);
app.get('/admin/ai-test', (req, res) =>
  aiTestPage(req, res).catch((err) => {
    console.error('AI test error:', err.message);
    res.status(500).send('AI test failed: ' + err.message);
  })
);

// Owner's private stats page: /admin?key=ADMIN_KEY (off until ADMIN_KEY is set in Render)
app.get('/admin', (req, res) =>
  adminPage(req, res).catch((err) => {
    console.error('Admin page error:', err.message);
    res.status(500).send('Could not load stats.');
  })
);

function page(title, body) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><style>body{font-family:system-ui,sans-serif;max-width:480px;margin:60px auto;padding:0 20px;color:#222}
h1{color:#1F4E79}.btn{display:inline-block;background:#25D366;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600}</style>
</head><body><h1>${title}</h1>${body}</body></html>`;
}

// POPIA: remove chats that have been inactive for 6 months, at start-up and then daily.
async function runPurge() {
  try {
    await seedTotals(await listSessions()); // once: start the never-go-down totals from existing chats
    const n = await purgeOldSessions(180);
    if (n) console.log(`POPIA clean-up: deleted ${n} inactive chat(s) older than 6 months`);
  } catch (err) {
    console.error('POPIA clean-up failed:', err.message);
  }
}
runPurge();
setInterval(runPurge, 24 * 60 * 60 * 1000);

app.listen(config.port, () => {
  console.log(`CVuma running on http://localhost:${config.port}`);
  console.log(`  AI:        ${config.anthropicKey ? 'Claude (' + config.anthropicModel + ')' : 'OFF – template text (set ANTHROPIC_API_KEY)'}`);
  console.log(`  WhatsApp (Meta):   ${metaEnabled() ? 'ON – webhook path /meta' : 'OFF (set META_ACCESS_TOKEN and META_PHONE_NUMBER_ID)'}`);
  console.log(`  WhatsApp (Twilio): ${whatsappEnabled() ? 'ON – webhook path /whatsapp' : 'OFF'}`);
  console.log(`  Storage:   ${storageName()}`);
  console.log(`  Voice:     ${config.openaiKey ? 'ON' : 'OFF (set OPENAI_API_KEY)'}`);
  console.log(`  Payments:  ${config.paymentMode}${config.paymentMode === 'payfast' ? (config.payfast.sandbox ? ' (sandbox)' : ' (LIVE)') : ''}, R${config.price}`);
});
