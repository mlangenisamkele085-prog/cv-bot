// Owner settings (saved with the chats, in one special row): is the bot open to the public, and who are the testers.
import { loadSession, getSession, updateSession } from './store.js';

export const SETTINGS_ID = '__settings__';

// "072 123 4567" / "+27 72 123 4567" / "wa:27721234567" -> "27721234567"
export function normalNumber(x) {
  let d = String(x || '').replace(/\D/g, '');
  if (d.startsWith('0') && d.length === 10) d = '27' + d.slice(1);
  return d;
}

export async function getSettings() {
  const s = await loadSession(SETTINGS_ID);
  return { open: s?.open ?? true, testers: s?.testers || [] };
}

export async function saveSettings(change) {
  await loadSession(SETTINGS_ID);
  const s = getSession(SETTINGS_ID);
  if (change.open !== undefined) s.open = change.open;
  if (change.testers) s.testers = [...new Set(change.testers.map(normalNumber).filter((n) => n.length >= 9))];
  await updateSession(s);
  return getSettings();
}

// May this person use the bot right now?
export async function allowedToUse(userId) {
  const { open, testers } = await getSettings();
  return open || testers.includes(normalNumber(userId));
}

// ---------- Running totals for the stats page ----------
// Only numbers, no personal details, so they stay even when someone replies DELETE (POPIA-friendly).
export async function bump(changes) {
  try {
    await loadSession(SETTINGS_ID);
    const s = getSession(SETTINGS_ID);
    s.totals ||= {};
    for (const [k, v] of Object.entries(changes)) s.totals[k] = Math.round(((s.totals[k] || 0) + v) * 100) / 100;
    await updateSession(s);
  } catch (err) {
    console.warn('Could not update totals:', err.message);
  }
}

// First run: start the totals from the chats that are already saved.
export async function seedTotals(sessions) {
  await loadSession(SETTINGS_ID);
  const s = getSession(SETTINGS_ID);
  if (s.totals?.seeded) return s.totals;
  const real = sessions.filter((x) => x && x.userId && x.userId !== SETTINGS_ID);
  const base = {
    started: real.length,
    cvs: real.filter((x) => x.cv).length,
    paid: real.filter((x) => x.paid).length,
    revenue: real.reduce((n, x) => n + (x.totalPaid || 0), 0),
    letters: real.reduce((n, x) => n + (x.letterCount || (x.letter ? 1 : 0)), 0),
    versions: real.reduce((n, x) => n + Math.max(0, (x.cvCount || (x.cv ? 1 : 0)) - 1), 0),
    invited: real.filter((x) => x.referredBy).length,
    invitedPaid: real.filter((x) => x.referralCounted).length,
  };
  // keep anything already counted since the update went live
  s.totals = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, Math.max(v, s.totals?.[k] || 0)]));
  s.totals.seeded = true;
  await updateSession(s);
  return s.totals;
}

export async function getTotals() {
  const s = await loadSession(SETTINGS_ID);
  return s?.totals || {};
}
