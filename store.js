// Where each person's progress and CV is saved.
//   - With SUPABASE_URL + SUPABASE_SERVICE_KEY set: a Supabase (Postgres) table, so nothing is lost
//     when the server restarts. Needed on free hosting, which wipes local files.
//   - Without them: a local JSON file (fine on your own computer).
// Sessions are also kept in memory while the server runs; call loadSession()/loadByToken()
// before using one so it is fetched from the database first.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { config } from './config.js';

const cache = new Map(); // userId -> session
const sb = config.supabase;
const useDb = Boolean(sb.url && sb.key);

// ---------- Supabase (REST over HTTPS, no extra packages) ----------
async function rest(method, query, body, extraHeaders = {}) {
  const res = await fetch(`${sb.url}/rest/v1/sessions${query}`, {
    method,
    headers: {
      apikey: sb.key,
      // Legacy service_role keys are JWTs ("eyJ...") and also go in Authorization;
      // newer secret keys ("sb_secret_...") must only be sent as apikey.
      ...(sb.key.startsWith('eyJ') ? { Authorization: `Bearer ${sb.key}` } : {}),
      'Content-Type': 'application/json',
      ...extraHeaders,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`Supabase ${method} ${res.status}: ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}
const enc = encodeURIComponent;

// ---------- Local JSON file ----------
const FILE = path.resolve('data', 'sessions.json');
function readFile() {
  try {
    return JSON.parse(fs.readFileSync(FILE, 'utf8'));
  } catch {
    return {};
  }
}
function writeFile() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(Object.fromEntries(cache), null, 2));
  fs.renameSync(tmp, FILE);
}
if (!useDb) for (const [k, v] of Object.entries(readFile())) cache.set(k, v);

export const storageName = () => (useDb ? 'Supabase database' : 'local file (data/sessions.json)');

// ---------- Public API ----------
function newSession(userId) {
  return {
    userId,
    step: 'start',
    data: { experience: [] },
    token: crypto.randomBytes(12).toString('hex'),
    paid: false,
    createdAt: new Date().toISOString(),
  };
}

// Fetch from the database into memory (no-op when already loaded or using the file).
export async function loadSession(userId) {
  if (cache.has(userId) || !useDb) return cache.get(userId) || null;
  const rows = await rest('GET', `?user_id=eq.${enc(userId)}&select=data`);
  if (rows?.[0]) cache.set(userId, rows[0].data);
  return cache.get(userId) || null;
}

export async function loadByToken(token) {
  for (const s of cache.values()) if (s.token === token) return s;
  if (!useDb) return null;
  const rows = await rest('GET', `?token=eq.${enc(token)}&select=data`);
  if (!rows?.[0]) return null;
  const s = rows[0].data;
  cache.set(s.userId, s);
  return s;
}

export function getSession(userId) {
  if (!cache.has(userId)) cache.set(userId, newSession(userId));
  return cache.get(userId);
}

// Read without creating (so a deleted user isn't re-created by accident).
export function peekSession(userId) {
  return cache.get(userId) || null;
}

export async function updateSession(session) {
  session.updatedAt = new Date().toISOString();
  cache.set(session.userId, session);
  if (!useDb) return writeFile();
  await rest(
    'POST',
    '?on_conflict=user_id',
    { user_id: session.userId, token: session.token, data: session, updated_at: session.updatedAt },
    { Prefer: 'resolution=merge-duplicates,return=minimal' }
  );
}

export async function resetSession(userId) {
  const old = cache.get(userId);
  const s = newSession(userId);
  if (old?.channel) s.channel = old.channel;
  cache.set(userId, s);
  await updateSession(s);
  return s;
}

// POPIA: the user can ask for everything to be deleted.
export async function deleteSession(userId) {
  cache.delete(userId);
  if (!useDb) return writeFile();
  await rest('DELETE', `?user_id=eq.${enc(userId)}`, null, { Prefer: 'return=minimal' });
}

// POPIA: don't keep personal information longer than needed.
// Deletes everyone whose chat has been inactive for `days` days (default 6 months).
export async function purgeOldSessions(days = 180) {
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  let removed = 0;
  for (const [id, s] of cache) {
    if (id === '__settings__') continue; // owner settings are never deleted
    if ((s.updatedAt || s.createdAt || '') < cutoff) {
      cache.delete(id);
      removed++;
    }
  }
  if (!useDb) {
    if (removed) writeFile();
    return removed;
  }
  const rows = await rest('DELETE', `?updated_at=lt.${enc(cutoff)}&user_id=neq.__settings__`, null, { Prefer: 'return=representation' });
  return Math.max(removed, Array.isArray(rows) ? rows.length : 0);
}

// Every saved chat (for the owner's stats page). Reads the whole table, which is fine for thousands of users.
export async function listSessions() {
  if (!useDb) return [...cache.values()];
  const out = [];
  for (let from = 0; ; from += 1000) {
    const rows = await rest('GET', `?select=data&order=updated_at.desc`, null, { Range: `${from}-${from + 999}` });
    out.push(...(rows || []).map((r) => r.data));
    if (!rows || rows.length < 1000) break;
  }
  return out;
}

// Find whose personal invite code this is (e.g. "THANDI7").
export async function findByRefCode(code) {
  for (const s of cache.values()) if (s.refCode === code) return s;
  if (!useDb) return null;
  const rows = await rest('GET', `?data->>refCode=eq.${enc(code)}&select=data`);
  if (!rows?.[0]) return null;
  const s = rows[0].data;
  cache.set(s.userId, s);
  return s;
}
