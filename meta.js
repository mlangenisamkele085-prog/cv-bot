// WhatsApp via Meta's WhatsApp Cloud API (no Twilio needed).
// Setup: developers.facebook.com -> your app -> WhatsApp -> API Setup.
//   META_ACCESS_TOKEN     the access token shown on API Setup
//   META_PHONE_NUMBER_ID  the "Phone number ID" shown on API Setup
//   META_VERIFY_TOKEN     any word you choose; type the same word in Meta's webhook settings
//   META_APP_SECRET       optional: App settings -> Basic -> App secret (checks messages really come from Meta)
import crypto from 'node:crypto';
import { config } from './config.js';
import { handleMessage } from './flow.js';
import { t } from './i18n.js';
import { pdfUrl, letterUrl } from './payments.js';
import { loadSession, peekSession } from './store.js';
import { canTranscribe, transcribe } from './transcribe.js';

const m = config.meta;
const graph = (path) => `${m.graphBase}/${m.graphVersion}/${path}`;

export const metaEnabled = () => Boolean(m.token && m.phoneNumberId);

async function callGraph(path, body) {
  const res = await fetch(graph(path), {
    method: 'POST',
    headers: { Authorization: `Bearer ${m.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = json.error || {};
    throw new Error(`Meta API ${res.status}: ${e.message || 'unknown error'} (code ${e.code ?? '?'})`);
  }
  return json;
}

// `to` is the person's WhatsApp number in digits, e.g. 27721234567
export async function sendMeta(to, replies, session) {
  if (!metaEnabled()) {
    console.log('[meta disabled] would send to', to, replies);
    return;
  }
  for (const r of replies) {
    let sentMenu = false;
    if (r.menu?.rows?.length) {
      try {
        await callGraph(`${m.phoneNumberId}/messages`, {
          messaging_product: 'whatsapp',
          to,
          type: 'interactive',
          interactive: {
            type: 'list',
            body: { text: r.menu.body.slice(0, 1024) },
            action: {
              button: r.menu.button.slice(0, 20),
              sections: [{ title: 'CV Bot', rows: r.menu.rows.slice(0, 10).map((x) => ({ id: x.id, title: x.title.slice(0, 24), description: x.description.slice(0, 72) })) }],
            },
          },
        });
        sentMenu = true;
      } catch (err) {
        console.warn('Tap menu failed, sending text instead:', err.message);
      }
    }
    if (!sentMenu) {
      await callGraph(`${m.phoneNumberId}/messages`, {
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { body: r.text, preview_url: true },
      });
    }
    if (r.pdf && session) {
      const name = (session.data?.name || 'CV').replace(/[^\w ]/g, '').replace(/ /g, '_');
      await callGraph(`${m.phoneNumberId}/messages`, {
        messaging_product: 'whatsapp',
        to,
        type: 'document',
        // a changing number makes WhatsApp fetch the latest CV instead of an older copy
        document: { link: `${pdfUrl(session)}?v=${Date.now()}`, filename: `CV_${name}.pdf`, caption: 'Your CV' },
      });
    }
    if (r.letter && session?.letter) {
      const name = (session.data?.name || 'Letter').replace(/[^\w ]/g, '').replace(/ /g, '_');
      // a changing number stops WhatsApp re-using an older letter for the same link
      await callGraph(`${m.phoneNumberId}/messages`, {
        messaging_product: 'whatsapp',
        to,
        type: 'document',
        document: { link: `${letterUrl(session)}?v=${Date.now()}`, filename: `Cover_Letter_${name}.pdf`, caption: 'Your cover letter' },
      });
    }
  }
}

// GET: Meta checks the webhook once when you save it in the dashboard.
export function metaVerify(req, res) {
  const ok = req.query['hub.mode'] === 'subscribe' && req.query['hub.verify_token'] === m.verifyToken;
  if (ok) {
    console.log('Meta webhook verified ✅');
    return res.status(200).send(req.query['hub.challenge']);
  }
  console.warn('Meta webhook verification failed: verify token did not match');
  res.sendStatus(403);
}

// POST: incoming messages (and delivery statuses, which we ignore).
export function metaWebhook(req, res) {
  if (m.appSecret) {
    const expected = 'sha256=' + crypto.createHmac('sha256', m.appSecret).update(req.rawBody || '').digest('hex');
    const got = req.get('x-hub-signature-256') || '';
    if (got.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(expected))) {
      console.warn('Rejected Meta webhook: bad signature (check META_APP_SECRET)');
      return res.sendStatus(403);
    }
  }
  res.sendStatus(200); // answer Meta straight away; we reply through the API

  const values = (req.body?.entry || []).flatMap((e) => (e.changes || []).map((c) => c.value || {}));

  // Delivery reports: log them so failed sends can be diagnosed.
  for (const st of values.flatMap((v) => v.statuses || [])) {
    const err = (st.errors || []).map((e) => `${e.code} ${e.title}${e.error_data?.details ? ' – ' + e.error_data.details : ''}`).join('; ');
    const line = `Meta delivery report: ${st.status} to ${st.recipient_id}${err ? ' ERROR ' + err : ''}`;
    err ? console.warn(line) : console.log(line);
  }

  const messages = values.flatMap((v) => v.messages || []);
  if (messages.length) console.log(`Meta: ${messages.length} incoming message(s)`);
  for (const msg of messages) {
    processMessage(msg).catch(async (err) => {
      console.error('Meta handling error:', err.message || err);
      await sendMeta(msg.from, [{ text: t(peekSession(`wa:${msg.from}`)?.lang, 'error') }]).catch(() => {});
    });
  }
}

async function processMessage(msg) {
  const to = msg.from;
  const userId = `wa:${to}`;
  await loadSession(userId);
  const L = peekSession(userId)?.lang;
  let text = '';

  if (msg.type === 'text') text = msg.text?.body || '';
  else if (msg.type === 'button') text = msg.button?.text || '';
  else if (msg.type === 'interactive') {
    const tap = msg.interactive?.list_reply || msg.interactive?.button_reply || {};
    text = tap.id || tap.title || ''; // a tap on the HELP menu arrives as its command word
  }
  else if (msg.type === 'audio') {
    if (!canTranscribe()) {
      await sendMeta(to, [{ text: t(L, 'noVoice') }]);
      return;
    }
    const audio = await downloadMedia(msg.audio.id);
    text = await transcribe(audio.buffer, audio.mime);
    await sendMeta(to, [{ text: t(L, 'heard', { text }) }]);
  } else {
    await sendMeta(to, [{ text: t(L, 'textOnly') }]);
    return;
  }

  const stepNow = peekSession(userId)?.step;
  if (stepNow === 'references' && text.trim()) await sendMeta(to, [{ text: t(L, 'writing') }]);
  if (stepNow === 'jobTarget' && text.trim().length > 1) await sendMeta(to, [{ text: t(L, 'rewriting') }]);
  if (stepNow === 'letterAd' && text.trim()) await sendMeta(to, [{ text: t(L, 'letterWriting') }]);
  const replies = await handleMessage(userId, text, { channel: 'meta' });
  await sendMeta(to, replies, peekSession(userId));
}

async function downloadMedia(id) {
  const auth = { Authorization: `Bearer ${m.token}` };
  const info = await (await fetch(graph(id), { headers: auth })).json();
  const file = await fetch(info.url, { headers: auth });
  return { buffer: Buffer.from(await file.arrayBuffer()), mime: info.mime_type || 'audio/ogg' };
}
