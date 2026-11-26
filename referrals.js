// Invite-a-friend discount.
//  - Normal price R30 (PRICE_FULL). Anyone who joins with a friend's link pays R25 (PRICE_INVITED).
//  - When 2 (REFERRALS_NEEDED) invited friends have PAID, the inviter's price drops to R25,
//    or, if they already paid R30, they get R5 off their next payment.
//  - Only paying friends count, each phone number can be invited only once ever (kept as a scrambled code),
//    and nobody can invite themselves. So faking invites always costs more than it saves.
import crypto from 'node:crypto';
import { config } from './config.js';
import { loadSession, getSession, updateSession, findByRefCode } from './store.js';
import { normalNumber, SETTINGS_ID, bump } from './settings.js';

const P = () => config.prices;
const money = (n) => Number(n).toFixed(2).replace(/\.00$/, '');

export function priceFor(s) {
  const p = P();
  if (!config.referrals) return Number(p.full).toFixed(2);
  // Friends' reward is either the lower price (not paid yet) or a one-off credit (already paid full price), never both.
  const friendsDiscount = (s.referralsPaid || 0) >= p.needed && !s.rewardAsCredit;
  let price = s.referredBy || friendsDiscount ? p.invited : p.full;
  price = Math.max(price - (s.credit || 0), 0);
  return price.toFixed(2);
}
export const priceVars = (s) => ({ full: money(P().full), invited: money(P().invited), needed: P().needed, credit: money(P().full - P().invited), price: money(priceFor(s)) });

export function inviteLink(s) {
  return `https://wa.me/${config.botNumber}?text=${encodeURIComponent('HI ' + s.refCode)}`;
}

// Gives the person their own code like "THANDI7" (first name + number), once.
export async function ensureCode(s) {
  if (s.refCode) return s.refCode;
  const base = (String(s.data?.name || '').split(' ')[0].toUpperCase().replace(/[^A-Z]/g, '') || 'CV').slice(0, 6);
  for (let i = 0; i < 50; i++) {
    const code = base + (2 + crypto.randomInt(i < 20 ? 98 : 998));
    if (!(await findByRefCode(code))) {
      s.refCode = code;
      return code;
    }
  }
  s.refCode = base + crypto.randomBytes(3).toString('hex').toUpperCase();
  return s.refCode;
}

// "HI THANDI7", "hi thandi7", "THANDI7" -> "THANDI7"
export function parseInvite(text) {
  const m = String(text || '').trim().match(/^(?:(?:hi|hello|hey|sawubona|molo|dumela|hallo|heita|howzit)[\s,!.:-]*)?([a-z]{2,8}\d{1,4}|[a-z]{2,8}[0-9a-f]{6})[\s!.]*$/i);
  return m ? m[1].toUpperCase() : null;
}

const hashNumber = (userId) => crypto.createHash('sha256').update('cvbot-invite:' + normalNumber(userId)).digest('hex').slice(0, 24);

// A new person arrived with someone's code. Returns the inviter's first name, or null if the code can't be used.
export async function applyInvite(s, code) {
  if (!config.referrals || s.referredBy) return null;
  const owner = await findByRefCode(code);
  if (!owner || owner.userId === s.userId || normalNumber(owner.userId) === normalNumber(s.userId)) return null;
  await loadSession(SETTINGS_ID);
  const settings = getSession(SETTINGS_ID);
  settings.refUsed ||= [];
  const h = hashNumber(s.userId);
  if (settings.refUsed.includes(h)) return null; // this number was already invited before (even after DELETE)
  settings.refUsed.push(h);
  await updateSession(settings);
  s.referredBy = owner.userId;
  bump({ invited: 1 });
  return String(owner.data?.name || '').split(' ')[0] || 'a friend';
}

// Called when someone pays. If they were invited, counts it for the inviter and returns [inviterSession, messageKey, vars].
export async function creditInviter(s) {
  if (!config.referrals || !s.referredBy || s.referralCounted) return null;
  const owner = await loadSession(s.referredBy);
  s.referralCounted = true;
  bump({ invitedPaid: 1 });
  if (!owner) return null;
  owner.referralsPaid = (owner.referralsPaid || 0) + 1;
  const vars = { ...priceVars(owner), friend: String(s.data?.name || '').split(' ')[0] || 'A friend', count: Math.min(owner.referralsPaid, P().needed) };
  let key = 'refProgress';
  if (owner.referralsPaid === P().needed) {
    if (owner.paid) {
      owner.credit = (owner.credit || 0) + (P().full - P().invited); // already paid full price: R5 off next time
      owner.rewardAsCredit = true;
      key = 'refCredit';
    } else key = 'refUnlocked';
  }
  await updateSession(owner);
  return owner.referralsPaid <= P().needed ? [owner, key, vars] : null;
}
