// Payment step after the CV is built.
//   free    -> PDF sent straight away
//   mock    -> fake "pay" link for testing
//   payfast -> real PayFast link; PayFast calls /payfast/notify (ITN) when paid
// We never touch card details: PayFast handles all of that.
import crypto from 'node:crypto';
import { config } from './config.js';
import { t } from './i18n.js';
import { priceFor, priceVars } from './referrals.js';

export function pdfUrl(s) {
  return `${config.baseUrl}/cv/${s.token}.pdf`;
}

export function letterUrl(s) {
  return `${config.baseUrl}/letter/${s.token}.pdf`;
}

// Just the payment link message (used for renewals after 30 days, and for a CV for a new person).
export function payLinkReply(s) {
  const link = config.paymentMode === 'payfast' ? payfastUrl(s) : `${config.baseUrl}/pay/mock/${s.token}`;
  return [{ text: t(s.lang, 'payHere', { price: priceVars(s).price, link }) }];
}

export function paymentReply(s) {
  if (s.paid || config.paymentMode === 'free') {
    s.paid = true;
    s.paidAt ||= new Date().toISOString();
    return [{ text: t(s.lang, 'hereCv'), pdf: true }];
  }
  const link = config.paymentMode === 'payfast' ? payfastUrl(s) : `${config.baseUrl}/pay/mock/${s.token}`;
  const v = priceVars(s);
  const tip = config.referrals && Number(priceFor(s)) >= config.prices.full ? '\n\n' + t(s.lang, 'shareTip', v) : '';
  return [{ text: t(s.lang, 'payHere', { price: v.price, link }) + tip }];
}

// --- PayFast ---------------------------------------------------------------

const payfastHost = () => (config.payfast.sandbox ? 'sandbox.payfast.co.za' : 'www.payfast.co.za');

// PHP-style urlencode, which is what PayFast's signature uses.
function phpEncode(v) {
  return encodeURIComponent(String(v).trim())
    .replace(/%20/g, '+')
    .replace(/[!'()*~]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}

function signature(pairs, passphrase) {
  let str = pairs
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}=${phpEncode(v)}`)
    .join('&');
  if (passphrase) str += `&passphrase=${phpEncode(passphrase)}`;
  return crypto.createHash('md5').update(str).digest('hex');
}

function payfastUrl(s) {
  // Order matters for the signature: follow PayFast's documented field order.
  const pairs = [
    ['merchant_id', config.payfast.merchantId],
    ['merchant_key', config.payfast.merchantKey],
    ['return_url', `${config.baseUrl}/pay/thanks`],
    ['cancel_url', `${config.baseUrl}/pay/cancelled`],
    ['notify_url', `${config.baseUrl}/payfast/notify`],
    ['m_payment_id', s.token],
    ['amount', priceFor(s)],
    ['item_name', 'Professional CV (PDF)'],
  ].filter(([, v]) => v !== '');
  const sig = signature(pairs, config.payfast.passphrase);
  const qs = [...pairs, ['signature', sig]].map(([k, v]) => `${k}=${phpEncode(v)}`).join('&');
  return `https://${payfastHost()}/eng/process?${qs}`;
}

// Checks an ITN (instant transaction notification) from PayFast.
// `rawBody` is the urlencoded POST body exactly as received (keeps field order).
export async function verifyPayfastItn(rawBody) {
  const params = new URLSearchParams(rawBody);
  const pairs = [...params.entries()].filter(([k]) => k !== 'signature');
  const expected = signature(pairs, config.payfast.passphrase);
  if (expected !== params.get('signature')) return { ok: false, reason: 'bad signature' };

  if (params.get('payment_status') !== 'COMPLETE') return { ok: false, reason: 'not complete' };

  // Ask PayFast to confirm the notification is genuine.
  const body = pairs.map(([k, v]) => `${k}=${phpEncode(v)}`).join('&');
  const res = await fetch(`https://${payfastHost()}/eng/query/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const verdict = (await res.text()).trim();
  if (verdict !== 'VALID') return { ok: false, reason: 'PayFast validate: ' + verdict };

  // The amount is checked against this person's own price (R30 or R25) by the server.
  return { ok: true, token: params.get('m_payment_id'), amount: Number(params.get('amount_gross')) };
}
