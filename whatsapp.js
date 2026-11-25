// WhatsApp via Twilio.
// Twilio gives a webhook only ~15 seconds, and writing the CV with AI can take longer,
// so we reply 200 immediately and send our messages through the REST API afterwards.
import twilio from 'twilio';
import { config } from './config.js';
import { handleMessage } from './flow.js';
import { pdfUrl } from './payments.js';
import { peekSession, updateSession } from './store.js';
import { canTranscribe, transcribe } from './transcribe.js';

const client = config.twilio.sid && config.twilio.token ? twilio(config.twilio.sid, config.twilio.token) : null;

export const whatsappEnabled = () => Boolean(client);

// Replies go out from the number the person messaged (saved per user), so the
// sandbox / business number doesn't have to be typed into .env.
let lastBotNumber = '';

export async function sendWhatsApp(to, replies, session, fromNumber) {
  if (!client) {
    console.log('[whatsapp disabled] would send to', to, replies);
    return;
  }
  const from = fromNumber || session?.botNumber || lastBotNumber || config.twilio.from;
  for (const r of replies) {
    const msg = { from, to, body: r.text };
    if (r.pdf && session) msg.mediaUrl = [pdfUrl(session)];
    await client.messages.create(msg);
  }
}

export function twilioWebhook(req, res) {
  // Reject requests that did not come from Twilio.
  if (client) {
    const valid = twilio.validateRequest(
      config.twilio.token,
      req.headers['x-twilio-signature'] || '',
      `${config.baseUrl}${req.originalUrl}`,
      req.body
    );
    if (!valid) {
      console.warn(`Rejected WhatsApp message: Twilio signature didn't match ${config.baseUrl}${req.originalUrl}`);
      return res.status(403).send('Invalid signature');
    }
  }

  res.type('text/xml').send('<Response></Response>');

  const from = req.body.From; // e.g. "whatsapp:+27721234567"
  if (req.body.To) lastBotNumber = req.body.To;
  processIncoming(from, req.body).catch(async (err) => {
    console.error('WhatsApp handling error:', err);
    await sendWhatsApp(from, [{ text: 'Sorry, something went wrong on our side. Please send your last answer again.' }], null, req.body.To);
  });
}

async function processIncoming(from, body) {
  let text = body.Body || '';
  const send = (replies, session) => sendWhatsApp(from, replies, session, body.To);

  if (Number(body.NumMedia) > 0 && String(body.MediaContentType0).startsWith('audio')) {
    if (!canTranscribe()) {
      await send([{ text: "🎙️ I can't listen to voice notes yet. Please type your answer." }]);
      return;
    }
    const audio = await fetch(body.MediaUrl0, {
      headers: { Authorization: 'Basic ' + Buffer.from(`${config.twilio.sid}:${config.twilio.token}`).toString('base64') },
    });
    text = await transcribe(Buffer.from(await audio.arrayBuffer()), body.MediaContentType0);
    await send([{ text: `🎙️ I heard: "${text}"` }]);
  }

  const session = peekSession(from);
  if (session?.step === 'references' && text.trim()) {
    await send([{ text: '⏳ Writing your CV… this takes about 20 seconds.' }]);
  }
  const replies = await handleMessage(from, text, { channel: 'whatsapp' });
  const s = peekSession(from);
  if (s && body.To && s.botNumber !== body.To) {
    s.botNumber = body.To;
    await updateSession(s);
  }
  await send(replies, s);
}
