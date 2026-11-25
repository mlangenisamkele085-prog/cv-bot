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
