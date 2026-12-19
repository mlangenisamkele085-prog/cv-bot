// The conversation: one question at a time, stored per user.
// handleMessage() returns a list of replies: { text } or { text, pdf: true }.
import { getSession, loadSession, updateSession, resetSession, deleteSession } from './store.js';
import { polishCv, writeLetter } from './ai.js';
import { paymentReply, payLinkReply } from './payments.js';
import { config } from './config.js';
import { allowedToUse, bump } from './settings.js';
import { priceVars, ensureCode, inviteLink, parseInvite, applyInvite } from './referrals.js';
import { t, LANGUAGE_MENU, EDUCATION_LABELS, EDIT_LABELS, parseLanguage } from './i18n.js';

const EDUCATION_LEVELS = ['Grade 9 or lower', 'Grade 10–11', 'Matric (Grade 12)', 'Certificate / N-level / TVET', 'Diploma', 'Degree'];

const MAX_JOBS = 4;
const MAX_SCHOOLS = 4;

// Forgiving match: ignores capitals, WhatsApp *bold* stars, punctuation and emojis ("*HELP*", "Help!", "yes 👍").
const clean = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/[*_~`"'.,!?¡¿:;()[\]]/g, '')
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
const is = (text, ...words) => words.includes(clean(text));

// HELP as a WhatsApp tap menu (the plain text list is kept for other channels).
const MENU_ORDER = ['CV', 'EDIT', 'LETTER', 'JOB', 'SHARE', 'LANGUAGE', 'RESTART', 'DELETE', 'ABOUT'];
function helpReply(L) {
  const text = t(L, 'help');
  const rows = [...text.matchAll(/^\*(\w+)\* – (.+)$/gm)]
    .filter(([, cmd]) => cmd !== 'HELP')
    .map(([, cmd, desc]) => ({ id: cmd, title: cmd, description: desc.slice(0, 72) }))
    .sort((a, b) => MENU_ORDER.indexOf(a.id) - MENU_ORDER.indexOf(b.id));
  return { text, menu: { body: t(L, 'helpIntro'), button: t(L, 'helpButton'), rows } };
}
// English and local words both work, whatever language was chosen.
const isYes = (t) => is(t, 'yes', 'y', 'yebo', 'ewe', 'e', 'ee', 'ja', 'ok', 'okay', '1');
const isNo = (t) => is(t, 'no', 'n', 'cha', 'hayi', 'tjhe', 'che', 'aowa', 'nee', '2');
// Leading "yes"/"ok" in any language, as in "yes code 10" or "yebo, Soweto": dropped before saving.
const LEAD_YES = /^(?:yes|yebo|ewe|e|ee|ja|jaa|yeah|yep|yup|sure|ok|okay|of course|definitely)\b[\s,.!:;-]+(?=\S)/i;
const stripLead = (t) => String(t || '').replace(LEAD_YES, '').trim();
// "no I don't have", "cha angina", "none at the moment" -> treated as SKIP on optional questions.
const NEG_START = /^(?:no|nope|none|nothing|nah|cha|hayi|tjhe|aowa|nee|geen|akukho|ayikho|ha ho)\b/i;
const NEG_PHRASE = /(don'?t have|do not have|haven'?t|never had|not yet|anginayo|angina|andinayo|andina|ha ke na|ha ke so|ha ho)/i;
const isNoneAnswer = (t) => {
  const x = String(t || '').trim();
  return (NEG_START.test(x) && x.length <= 60 && !/@|\d{3,}/.test(x)) || (NEG_PHRASE.test(x) && x.length <= 60 && !/\d/.test(x));
};
// Questions where people type their own words (the leading "yes" is removed there).
const FREE_TEXT_STEPS = new Set(['email', 'nationality', 'nationalityOther', 'idNumber', 'idOther', 'location', 'target', 'eduSchool', 'eduSchoolNext',
  'subjects', 'expRole', 'expRoleNext', 'expWhere', 'expWhen', 'eduProgress', 'expDuties', 'skills', 'achievements', 'certificates', 'interests', 'languages',
  'licence', 'availability', 'references', 'jobTarget', 'letterJob', 'letterAd']);
const STILL_STUDYING = /\b(still|studying|current|currently|present|now)\b|ngisafunda|ngisa|ndisafunda|ndisa|sa ntse|ke sa/i;
// A work period mentions a year, a month, or "still/now" in any of the 4 languages.
const HAS_DATE = /\b(19|20)\d\d\b|\b\d{1,2}\s*(months?|years?|weeks?|yrs?)\b|\b(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december)\b|\b(still|present|current|now)\b|ngisasebenza|ndisasebenza|sa ntse|manje|ngoku|hona joale|izinyanga|iinyanga|dikgwedi|unyaka|selemo|years?/i;
const OPTIONAL_STEPS = new Set(['expWhen', 'eduProgress', 'email', 'idNumber', 'idOther', 'subjects', 'achievements', 'certificates', 'interests', 'references']);

// "no" as a word only (in menus, "2" is a menu number, not "no")
const isNoWord = (t) => is(t, 'no', 'n', 'cha', 'hayi', 'tjhe', 'che', 'aowa', 'nee');
const isSkip = (t) => is(t, 'skip', 'none', 'no', '-', 'n/a', 'dlula', 'tsiba', 'feta', 'cha', 'hayi', 'tjhe', 'akukho', 'ha ho');

export const FOUNDER = 'Samkele Mlangeni';

// ---------- Answer checks ----------
// Words that are never a real answer to an open question.
const FILLER = new Set(['yes', 'no', 'ok', 'okay', 'k', 'lol', 'haha', 'hahaha', 'hi', 'hello', 'hey', 'test', 'testing', 'idk',
  'hmm', 'hm', 'eish', 'nothing', 'none', 'skip', 'na', 'n/a', 'yebo', 'cha', 'ewe', 'hayi', 'e', 'tjhe', 'dlula', 'tsiba', 'feta', 'what', 'why']);
const KEYBOARD = /(qwer|wert|asdf|sdfg|dfgh|fghj|ghjk|hjkl|zxcv|xcvb|cvbn|vbnm|uiop|yuio|poiu|lkjh|mnbv)/i;
const letters = (t) => (String(t).match(/\p{L}/gu) || []).length;
function isGibberishWord(w) {
  const x = w.toLowerCase();
  if (x.length < 4) return false;
  if (/(.)\1{3,}/.test(x)) return true; // jjjjj
  if (KEYBOARD.test(x)) return true; // asdfgh
  if (x.length >= 5 && !/[aeiouy]/.test(x)) return true; // no vowels at all
  return false;
}
// 'ok' = looks like a real answer; otherwise the reason to ask again.
function checkAnswer(text, { optional = false, max = 1200 } = {}) {
  const t = String(text || '').trim();
  if (t.length > max) return 'tooLong';
  if (optional && isSkip(t)) return 'ok';
  if (letters(t) < 2) return 'notClear'; // empty, emojis only, "???", "12345"
  if (FILLER.has(clean(t))) return 'notClear';
  const words = t.match(/\p{L}+/gu) || [];
  if (words.length && words.every(isGibberishWord)) return 'notClear';
  return 'ok';
}

// ---------- Commands in every language (they work whatever language the chat is in) ----------
const CMD = {
  delete: ['delete', 'delete my data', 'delete everything', 'erase', 'remove my data',
    'susa', 'susa konke', 'susa imininingwane yami', 'cisha', 'cima', 'cima konke', 'cima yonke into', 'cima iinkcukacha zam',
    'hlakola', 'hlakola tsohle', 'hlakola dintlha tsa ka', 'skrap', 'vee uit', 'verwyder'],
  language: ['language', 'lang', 'languages', 'change language', 'languages menu',
    'ulimi', 'shintsha ulimi', 'izilimi', 'ulwimi', 'tshintsha ulwimi', 'iilwimi', 'puo', 'fetola puo', 'dipuo', 'taal', 'verander taal'],
  help: ['help', 'menu', 'options', 'commands', 'what can you do',
    'usizo', 'siza', 'ngisize', 'ngicela usizo', 'okukhethwayo', 'uncedo', 'ncedisa', 'ndincede', 'iinketho',
    'thuso', 'nthuse', 'ke kopa thuso', 'dikgetho', 'hulp', 'help my'],
  about: ['about', 'founder', 'who made you', 'who are you', 'who owns you', 'what is cv bot', 'about cv bot', 'cvuma', 'what is cvuma', 'about cvuma',
    'ungubani', 'ungubani wena', 'ubani okwenzile', 'mayelana', 'mayelana ne cv bot',
    'ungubani na', 'ngubani okwenzileyo', 'malunga', 'malunga ne cv bot',
    'o mang', 'o mang wena', 'ke mang ya o entseng', 'mabapi', 'mabapi le cv bot', 'oor', 'oor cv bot', 'wie is jy'],
  cv: ['cv', 'pdf', 'pay', 'link', 'my cv', 'send cv', 'send my cv', 'get cv', 'download',
    'i-cv', 'icv', 'i-cv yami', 'thumela i-cv', 'khokha', 'i-cv yam', 'thumela i-cv yam', 'hlawula',
    'cv ya ka', 'romela cv', 'romela cv ya ka', 'lefa', 'my cv asseblief', 'betaal'],
  edit: ['edit', 'change', 'fix', 'correct', 'update', 'change my cv', 'edit my cv',
    'lungisa', 'shintsha', 'guqula', 'lungisa i-cv', 'shintsha i-cv', 'tshintsha', 'hlela', 'lungisa i-cv yam',
    'fetola', 'lokisa', 'fetola cv', 'lokisa cv', 'verander', 'wysig', 'regmaak'],
  letter: ['letter', 'cover letter', 'motivational letter', 'application letter',
    'incwadi', 'incwadi yesicelo', 'ileta', 'ileta yesicelo', 'leta', 'lengolo', 'lengolo la kopo', 'brief', 'aansoekbrief', 'dekbrief'],
  job: ['job', 'new job', 'other job', 'another job', 'different job', 'new version',
    'umsebenzi', 'omunye umsebenzi', 'umsebenzi omusha', 'msebenzi', 'omnye umsebenzi', 'umsebenzi omtsha',
    'mosebetsi', 'mosebetsi o mong', 'mosebetsi o motjha', 'werk', 'ander werk'],
  done: ['done', 'finish', 'finished', 'ready', 'complete', 'thats all',
    'qedile', 'ngiqedile', 'sengiqedile', 'kuphelile', 'gqibile', 'ndigqibile', 'sendigqibile', 'kugqityiwe',
    'qetile', 'ke qetile', 'ke feditse', 'ho phethehile', 'klaar', 'ek is klaar'],
  share: ['share', 'invite', 'invite friends', 'refer', 'my link', 'referral', 'discount',
    'abelana', 'yabelana', 'mema', 'mema abangani', 'isixhumanisi sami', 'mema abahlobo', 'ikhonkco lam', 'isaphulelo',
    'arolelana', 'mema metswalle', 'lehokela la ka', 'phokotso', 'deel', 'nooi', 'afslag'],
  cancel: ['cancel', 'back', 'go back', 'stop', 'never mind',
    'khansela', 'yeka', 'musa', 'buyela emuva', 'rhoxisa', 'yeka', 'buyela umva', 'hlakola taelo', 'emisa', 'kgutlela morao', 'kanselleer', 'terug'],
};
const cmd = (name, t) => is(t, ...CMD[name]);

// RESTART in any language, whatever language the chat is in.
// (A bare "qala" is NOT included: it means "start" and is used to begin the interview.)
const isRestart = (t) =>
  is(t,
    // English
    'restart', 'start over', 'start again', 'begin again', 'new', 'new cv', 'reset', 'redo', 'start afresh', 'from the beginning',
    // isiZulu
    'qala kabusha', 'qala futhi', 'phinda uqale', 'ngiqala kabusha', 'ngifuna ukuqala kabusha', 'qalisa kabusha', 'buyela ekuqaleni', 'kabusha',
    // isiXhosa
    'qala kwakhona', 'qalisa kwakhona', 'phinda uqalise', 'ndiqala kwakhona', 'ndifuna ukuqala kwakhona', 'buyela ekuqaleni', 'kwakhona',
    // Sesotho
    'qala hape', 'qala botjha', 'qala bocha', 'qala ka botjha', 'simolla hape', 'qalella hape', 'ke batla ho qala hape', 'botjha',
    // Afrikaans (common in SA chats)
    'begin weer', 'herbegin', 'begin oor');

// "ANY" in each language = a general CV for any kind of job.
const isAnyJob = (t) =>
  is(t, 'any', 'anything', 'any job', 'general', 'general cv', 'all', '0', 'noma yini', 'noma yimuphi', 'nanoma yini',
    'nantoni na', 'nantoni', 'nawuphi na', 'eng kapa eng', 'ofe kapa ofe', 'mosebetsi ofe kapa ofe');

const lang = (s) => s.lang || 'en';

// EDIT menu: [first question to ask, questions that mean "this part is finished", what to clear first]
const EDIT_ITEMS = [
  ['name', ['phoneConfirm', 'phone']],
  ['phone', ['email']],
  ['email', ['nationality']],
  ['nationality', ['location']],
  ['location', ['target']],
  ['target', ['eduLevel']],
  ['eduLevel', ['expAsk'], 'education'],
  ['expAsk', ['skills'], 'experience'],
  ['skills', ['achievements']],
  ['achievements', ['certificates']],
  ['certificates', ['interests']],
  ['interests', ['languages']],
  ['languages', ['licence']],
  ['licence', ['transport']],
  ['transport', ['availability']],
  ['availability', ['references']],
  ['references', []],
];

// ---------- Paid CVs: 30 days of free changes, for one person ----------
const FREE_DAYS = 30;
// 'ok' | 'unpaid' | 'expired'
function changeWindow(s) {
  if (config.paymentMode === 'free') return 'ok';
  if (!s.paid) return 'unpaid';
  s.paidAt ||= new Date().toISOString(); // CVs paid before this rule existed start their 30 days now
  return Date.now() - new Date(s.paidAt).getTime() < FREE_DAYS * 864e5 ? 'ok' : 'expired';
}
function expiredReply(s) {
  s.renewing = true; // the next payment starts a fresh 30 days
  return [{ text: t(lang(s), 'expired', { price: priceVars(s).price }) }, ...payLinkReply(s)];
}
// Same person? Small spelling fixes are fine ("Nkozi" -> "Nkosi"); a different person is not.
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
function sameName(a, b) {
  const tok = (x) => String(x || '').toLowerCase().match(/\p{L}+/gu) || [];
  const A = tok(a), B = tok(b);
  if (!A.length || !B.length) return true;
  if (lev(A.join(' '), B.join(' ')) <= 3) return true;
  const near = (x, y) => lev(x, y) <= Math.max(1, Math.floor(Math.min(x.length, y.length) / 4));
  return near(A[0], B[0]) && near(A[A.length - 1], B[B.length - 1]);
}
// While editing a paid CV: does this change turn it into someone else's CV?
function needsNewPersonCheck(s) {
  return config.paymentMode !== 'free' && s.paid && s.editStop && !s.newPersonOk;
}
function askNewPerson(s, pendingStep, pendingText) {
  s.pending = { step: pendingStep, text: pendingText };
  s.step = 'newPerson';
  return [{ text: t(lang(s), 'newPerson', { price: config.price }) }];
}
const CONTACT_ITEMS = [2, 3, 5]; // phone, email, area
const BIG_ITEMS = [7, 8]; // education, work experience

// School subjects are only asked of people whose highest education is Matric or lower.
const SCHOOL_LEVEL_MAX = 3;
const needsSubjects = (d) => {
  const i = EDUCATION_LEVELS.indexOf(d.educationLevel);
  return i >= 0 && i < SCHOOL_LEVEL_MAX;
};

export async function handleMessage(userId, rawText, { channel = 'web' } = {}) {
  const text = (rawText || '').trim();
  await loadSession(userId);
  let s = getSession(userId);
  s.channel = channel;
  const L = lang(s);
  if (!s.counted && s.step === 'start') {
    s.counted = true; // counted once in the running totals, even if they DELETE later
    bump({ started: 1 });
  }

  // Global commands (English keywords work in every language)
  if (cmd('delete', text)) {
    await deleteSession(userId);
    return [{ text: t(L, 'deleted') }];
  }

  // Testing mode: while the bot is switched off, only testers can use it (DELETE above always works).
  if (!(await allowedToUse(userId))) return [{ text: t(L, 'closed') }];

  // Someone tapped a friend's invite link ("HI THANDI7") before starting.
  const code = config.referrals && ['start', 'language'].includes(s.step) && !s.data?.name ? parseInvite(text) : null;
  if (code) {
    const inviter = await applyInvite(s, code);
    s.step = 'language';
    await updateSession(s);
    const v = priceVars(s);
    const hello = inviter ? `🎉 Welcome! You were invited by *${inviter}*, so your CV costs *R${v.invited}* instead of R${v.full}.\n\n` : '';
    return [{ text: hello + LANGUAGE_MENU }];
  }

  // SHARE: personal invite link to forward, plus progress.
  if (cmd('share', text)) {
    if (!config.referrals) return [helpReply(L)];
    await ensureCode(s);
    await updateSession(s);
    const v = priceVars(s);
    const reward = (s.referralsPaid || 0) >= config.prices.needed ? t(L, 'rewardDone') : s.paid ? t(L, 'rewardCredit', v) : t(L, 'rewardPrice', v);
    return [
      { text: t(L, 'shareIntro', { ...v, reward, count: Math.min(s.referralsPaid || 0, v.needed) }) },
      { text: t(L, 'shareForward', { ...v, link: inviteLink(s) }) },
    ];
  }
  if (isRestart(text)) {
    // A fresh CV, but keep the invite code, friends count and any credit (so shared links keep working).
    const keep = Object.fromEntries(['refCode', 'referralsPaid', 'credit', 'rewardAsCredit', 'referredBy', 'referralCounted', 'lang', 'counted'].filter((k) => s[k] !== undefined).map((k) => [k, s[k]]));
    s = await resetSession(userId);
    Object.assign(s, keep);
    s.channel = channel;
    s.step = 'language';
    await updateSession(s);
    return [{ text: LANGUAGE_MENU }];
  }
  if (cmd('language', text)) {
    if (s.step !== 'language') s.resumeStep = s.step;
    s.step = 'language';
    await updateSession(s);
    return [{ text: LANGUAGE_MENU }];
  }
  if (cmd('help', text)) return [helpReply(L)];
  if (cmd('about', text)) return [{ text: t(L, 'about', { founder: FOUNDER }) }];

  if (cmd('edit', text)) {
    if (s.step === 'done') {
      if (changeWindow(s) === 'expired') {
        const r = expiredReply(s);
        await updateSession(s);
        return r;
      }
      s.step = 'editMenu';
      await updateSession(s);
      return [{ text: currentQuestion(s) }];
    }
    if (!['start', 'language', 'consent', 'editMenu'].includes(s.step) && !s.editStop) {
      return [{ text: t(L, 'editLater') + '\n\n' + currentQuestion(s) }];
    }
  }

  // Menu commands that only make sense once the CV exists (tapped too early from the HELP menu).
  if ((cmd('cv', text) || cmd('job', text) || cmd('letter', text)) && !['done', 'start', 'language', 'consent', 'editMenu'].includes(s.step)) {
    const q = currentQuestion(s);
    return [{ text: t(L, 'afterCv') + (q ? '\n\n' + q : '') }];
  }

  // A greeting in the middle of the interview repeats the current question instead of being saved as an answer.
  if (is(text, 'hi', 'hello', 'hey', 'sawubona', 'molo', 'dumela', 'howzit', 'hallo', 'heita')) {
    if (s.step === 'start' || s.step === 'language' || !s.lang) {
      // Someone mid-way through from before languages existed keeps their place.
      if (!s.lang && !['start', 'language', 'consent'].includes(s.step)) s.resumeStep = s.step;
      s.step = 'language';
      await updateSession(s);
      return [{ text: LANGUAGE_MENU }];
    }
    if (s.step === 'consent') return [{ text: t(L, 'welcome', { founder: FOUNDER }) }];
    const q = currentQuestion(s);
    if (q) return [{ text: t(L, 'welcomeBack') + '\n\n' + q }];
  }

  const replies = await step(s, text, channel);
  await updateSession(s);
  return replies;
}

function currentQuestion(s) {
  const L = lang(s);
  const d = s.data || {};
  switch (s.step) {
    case 'language':
      return LANGUAGE_MENU;
    case 'consent':
      return t(L, 'welcome', { founder: FOUNDER });
    case 'phoneConfirm':
      return t(L, 'phoneConfirm', { phone: d.waPhone });
    case 'eduLevel':
      return t(L, 'eduLevel') + '\n' + EDUCATION_LABELS[L].map((v, i) => `${i + 1}. ${v}`).join('\n');
    case 'expRoleNext':
      return t(L, 'expRoleNext', { n: (d.experience || []).length + 1 });
    case 'expMore':
      return t(L, 'expMore', { n: (d.experience || []).length });
    case 'jobTarget':
      return t(L, 'jobAsk');
    case 'letterJob':
      return t(L, 'letterAsk');
    case 'newPerson':
      return t(L, 'newPerson', { price: config.price });
    case 'editMenu':
      return t(L, s.editChanged ? 'editMore' : 'editMenu', { list: EDIT_LABELS[L].map((v, i) => `${i + 1}. ${v}`).join('\n') });
    case 'done':
    case 'start':
      return null;
    default:
      try {
        return t(L, s.step);
      } catch {
        return null;
      }
  }
}

async function step(s, text, channel) {
  if (FREE_TEXT_STEPS.has(s.step)) {
    text = stripLead(text);
    if (OPTIONAL_STEPS.has(s.step) && isNoneAnswer(text)) text = 'skip';
  }
  const d = s.data;
  d.experience ||= [];
  d.education ||= [];
  const L = lang(s);
  // After one part is edited: save it and show the menu again; the CV is rebuilt only on DONE.
  const backToEditMenu = (s) => {
    delete s.editStop;
    s.editChanged = true;
    s.step = 'editMenu';
    return [{ text: currentQuestion(s) }];
  };
  const ask = (next) => {
    if (s.editStop && s.editStop.includes(next)) return backToEditMenu(s); // part edited: offer more changes
    s.step = next;
    return [{ text: currentQuestion(s) }];
  };
  const say = (key, vars) => [{ text: t(L, key, vars) }];
  // Ask the same question again with a short explanation (used when an answer doesn't make sense).
  const again = (reason) => [{ text: t(L, reason) + '\n\n' + currentQuestion(s) }];
  const bad = (opts) => {
    const r = checkAnswer(text, opts);
    return r === 'ok' ? null : again(r);
  };

  switch (s.step) {
    case 'start':
      s.step = 'language';
      return [{ text: LANGUAGE_MENU }];

    case 'language': {
      const chosen = parseLanguage(text);
      if (!chosen) return [{ text: LANGUAGE_MENU }];
      s.lang = chosen;
      const resume = s.resumeStep;
      delete s.resumeStep;
      if (resume && !['start', 'language', 'consent'].includes(resume)) {
        s.step = resume;
        const q = currentQuestion(s);
        return [{ text: t(chosen, 'langSet') + (q ? '\n\n' + q : '') }];
      }
      if (resume === 'done') {
        s.step = 'done';
        return [{ text: t(chosen, 'langSet') }];
      }
      s.step = 'consent';
      return [{ text: t(chosen, 'welcome', { founder: FOUNDER }) }];
    }

    case 'editMenu': {
      // DONE (or CANCEL after something was already changed): build the updated CV now.
      if (cmd('done', text) || (s.editChanged && (cmd('cancel', text) || isNoWord(text)))) {
        if (s.editChanged) {
          delete s.editChanged;
          return finish(s);
        }
        s.step = 'done';
        return say('editCancelled');
      }
      if (cmd('cancel', text) || isNoWord(text)) {
        s.step = 'done';
        return say('editCancelled');
      }
      const item = EDIT_ITEMS[Number(text.replace(/\D/g, '')) - 1];
      if (!item) return [{ text: t(L, 'pickNumber', { max: EDIT_ITEMS.length }) + '\n\n' + currentQuestion(s) }];
      const num = Number(text.replace(/\D/g, ''));
      if (needsNewPersonCheck({ ...s, editStop: true }) && [...CONTACT_ITEMS, ...BIG_ITEMS].includes(num)) {
        s.majorEdits = [...new Set([...(s.majorEdits || []), num])];
        const swapped = BIG_ITEMS.every((n) => s.majorEdits.includes(n)) && CONTACT_ITEMS.some((n) => s.majorEdits.includes(n));
        if (swapped) {
          s.editStop = item[1];
          if (item[2] === 'education') d.education = [];
          if (item[2] === 'experience') d.experience = [];
          return askNewPerson(s, item[0], null);
        }
      }
      const [start, stop, clear] = item;
      if (clear === 'education') d.education = [];
      if (clear === 'experience') d.experience = [];
      s.editStop = stop;
      s.step = start === 'phone' ? 'phone' : start;
      return [{ text: currentQuestion(s) }];
    }

    case 'newPerson': {
      const p = s.pending || {};
      delete s.pending;
      if (isYes(text)) {
        s.newPersonOk = true; // this becomes a new, unpaid CV
        s.paid = false;
        delete s.paidAt;
        s.majorEdits = [];
        s.step = p.step || 'done';
        if (p.text) return step(s, p.text, channel);
        return [{ text: currentQuestion(s) }];
      }
      delete s.editStop;
      if (s.editChanged) {
        s.step = 'editMenu'; // keep the changes they already made
        return [{ text: currentQuestion(s) }];
      }
      s.step = 'done';
      return say('editCancelled');
    }

    case 'consent':
      if (isYes(text) || is(text, 'start', 'qala')) return ask('name');
      return say('notReady');

    case 'name':
      if (text.length < 3 || text.length > 70 || /\d/.test(text) || checkAnswer(text) !== 'ok' || /[^\p{L}\s'’.-]/u.test(text)) return say('badName');
      if (needsNewPersonCheck(s) && d.name && !sameName(d.name, text)) return askNewPerson(s, 'name', text);
      d.name = titleCase(text);
      if (channel === 'whatsapp' || channel === 'meta') {
        d.waPhone = formatSaPhone(s.userId.replace(/^(whatsapp|wa):/, ''));
        return ask('phoneConfirm');
      }
      return ask('phone');

    case 'phoneConfirm':
      if (isYes(text)) {
        d.phone = d.waPhone;
        return ask('email');
      }
      if (text.replace(/\D/g, '').length >= 9) {
        d.phone = formatSaPhone(text);
        return ask('email');
      }
      return [{ text: currentQuestion(s) }];

    case 'phone':
      if (text.replace(/\D/g, '').length < 9) return say('badPhone');
      d.phone = formatSaPhone(text);
      return ask('email');

    case 'email':
      if (isSkip(text)) d.email = '';
      else if (!/\S+@\S+\.\S+/.test(text)) return say('badEmail');
      else d.email = text.match(/[^\s,;:<>()]+@[^\s,;:<>()]+\.[^\s,;:<>().]+/)[0].toLowerCase();
      return ask('nationality');

    case 'nationality':
      if (text.trim() === '1' || isSouthAfrican(text)) {
        d.nationality = 'South African';
        return ask('idNumber');
      }
      if (text.trim() === '2') return ask('nationalityOther');
      if (checkAnswer(text, { max: 60 }) !== 'ok') return again('notClear');
      d.nationality = titleCase(text.trim());
      return ask('idOther');

    case 'nationalityOther':
      if (checkAnswer(text, { max: 60 }) !== 'ok') return again('notClear');
      if (isSouthAfrican(text)) {
        d.nationality = 'South African';
        return ask('idNumber');
      }
      d.nationality = titleCase(text.trim());
      return ask('idOther');

    case 'idNumber': {
      if (isSkip(text)) {
        d.idNumber = '';
        return ask('location');
      }
      const check = checkSaId(text);
      if (!check.ok) return [{ text: t(L, check.reasonKey, { n: check.digits }) + '\n\n' + t(L, 'idRetry') }];
      if (needsNewPersonCheck(s) && d.idNumber && d.idNumber.replace(/\D/g, '') !== check.id) return askNewPerson(s, 'idNumber', text);
      d.idNumber = check.id;
      d.dateOfBirth = check.dateOfBirth;
      return ask('location');
    }

    case 'idOther':
      if (!isSkip(text) && (text.replace(/[^\p{L}\d]/gu, '').length < 5 || text.length > 30)) return again('notClear');
      if (needsNewPersonCheck(s) && d.idNumber && !isSkip(text) && d.idNumber.replace(/\W/g, '').toLowerCase() !== text.replace(/\W/g, '').toLowerCase()) return askNewPerson(s, 'idOther', text);
      d.idNumber = isSkip(text) ? '' : text.replace(/\s+/g, ' ').trim();
      return ask('location');

    case 'location': {
      const b = bad({ max: 100 });
      if (b) return b;
      d.location = titleCase(text);
      return ask('target');
    }

    case 'target':
      if (isAnyJob(text)) {
        d.target = '';
        d.generalCv = true;
      } else {
        const b = bad({ max: 150 });
        if (b) return b;
        d.target = text;
        d.generalCv = false;
      }
      return ask('eduLevel');

    case 'letterJob':
      if (checkAnswer(text, { max: 200 }) !== 'ok') return again('notClear');
      s.letterJob = text;
      return ask('letterAd');

    case 'letterAd': {
      if (!isSkip(text) && checkAnswer(text, { max: 4000 }) !== 'ok') return again('notClear');
      const job = s.letterJob || d.target || '';
      delete s.letterJob;
      s.step = 'done';
      const letter = await writeLetter(s.cv, job, isSkip(text) ? '' : text);
      s.letter = letter;
      s.letterCount = (s.letterCount || 0) + 1;
      if (s.counted) bump({ letters: 1 });
      const body = [letter.salutation + ',', ...letter.paragraphs, letter.closing + ',', d.name].join('\n\n');
      return [
        { text: t(L, 'letterReady', { job: letter.job_title || job }), letter: true },
        { text: body },
        { text: t(L, 'letterAgain') },
      ];
    }

    case 'jobTarget':
      // Re-write the finished CV for a different job, using the same answers.
      if (!isAnyJob(text) && checkAnswer(text, { max: 150 }) !== 'ok') return again('notClear');
      if (isAnyJob(text)) {
        d.target = '';
        d.generalCv = true;
      } else {
        d.target = text;
        d.generalCv = false;
      }
      return finish(s);

    case 'eduLevel': {
      const level = EDUCATION_LEVELS[Number(text.replace(/\D/g, '')) - 1];
      if (!level) return [{ text: t(L, 'pickNumber', { max: 6 }) + '\n\n' + currentQuestion(s) }];
      d.educationLevel = level; // always stored in English for the CV
      if (!needsSubjects(d)) d.subjects = '';
      return ask('eduSchool');
    }

    case 'eduSchool':
    case 'eduSchoolNext':
      {
        const b = bad({ max: 300 });
        if (b) return b;
      }
      d.education.push(text);
      if (STILL_STUDYING.test(text) && !/\b(19|20)\d\d\b/.test(text)) return ask('eduProgress');
      if (d.education.length >= MAX_SCHOOLS) {
        const r = await ask(needsSubjects(d) ? 'subjects' : 'expAsk');
        return [{ text: t(L, 'maxSchools', { n: MAX_SCHOOLS }) }, ...r];
      }
      return ask('eduMore');

    case 'eduProgress': {
      const b = bad({ optional: true, max: 200 });
      if (b) return b;
      if (!isSkip(text)) d.education[d.education.length - 1] += ` (expected finish / results so far: ${text})`;
      if (d.education.length >= MAX_SCHOOLS) {
        const r = await ask(needsSubjects(d) ? 'subjects' : 'expAsk');
        return [{ text: t(L, 'maxSchools', { n: MAX_SCHOOLS }) }, ...r];
      }
      return ask('eduMore');
    }

    case 'eduMore':
      if (isYes(text)) return ask('eduSchoolNext');
      if (isNo(text)) return ask(needsSubjects(d) ? 'subjects' : 'expAsk');
      return say('yesNo');

    case 'subjects': {
      const b = bad({ optional: true, max: 400 });
      if (b) return b;
      d.subjects = isSkip(text) ? '' : text;
      return ask('expAsk');
    }

    case 'expAsk':
      if (isYes(text)) return ask('expRole');
      if (isNo(text)) return ask('skills');
      return say('yesNo');

    case 'expRole':
    case 'expRoleNext': {
      const b = bad({ max: 120 });
      if (b) return b;
      s.draftJob = { role: text };
      return ask('expWhere');
    }

    case 'expWhere': {
      const b = bad({ max: 200 });
      if (b) return b;
      s.draftJob ||= { role: '' };
      s.draftJob.where = text;
      if (!HAS_DATE.test(text)) return ask('expWhen');
      return ask('expDuties');
    }

    case 'expWhen': {
      const b = bad({ optional: true, max: 120 });
      if (b) return b;
      s.draftJob ||= { role: '', where: '' };
      if (!isSkip(text)) s.draftJob.where += `, ${text}`;
      return ask('expDuties');
    }

    case 'expDuties': {
      const b = bad({ max: 1500 });
      if (b) return b;
      s.draftJob ||= { role: '', where: '' };
      s.draftJob.duties = text;
      d.experience.push(s.draftJob);
      delete s.draftJob;
      if (d.experience.length >= MAX_JOBS) {
        const r = await ask('skills');
        return [{ text: t(L, 'maxJobs', { n: MAX_JOBS }) }, ...r];
      }
      return ask('expMore');
    }

    case 'expMore':
      if (isYes(text)) return ask('expRoleNext');
      if (isNo(text)) return ask('skills');
      return say('yesNo');

    case 'skills': {
      const b = bad({ max: 600 });
      if (b) return b;
      d.skills = text;
      return ask('achievements');
    }

    case 'achievements': {
      const b = bad({ optional: true, max: 800 });
      if (b) return b;
      d.achievements = isSkip(text) ? '' : text;
      return ask('certificates');
    }

    case 'certificates': {
      const b = bad({ optional: true, max: 800 });
      if (b) return b;
      d.certificates = isSkip(text) ? '' : text;
      return ask('interests');
    }

    case 'interests': {
      const b = bad({ optional: true, max: 800 });
      if (b) return b;
      d.interests = isSkip(text) ? '' : text;
      return ask('languages');
    }

    case 'languages': {
      const b = bad({ max: 200 });
      if (b) return b;
      d.languages = text;
      return ask('licence');
    }

    case 'licence':
      if (isNoneAnswer(text)) text = 'no';
      if (!(isNo(text) || isSkip(text)) && !formatLicence(text)) return [{ text: t(L, 'badLicence') }];
      d.licence = isNo(text) || isSkip(text) ? '' : formatLicence(text);
      d.pdp = '';
      // Already said it in the answer ("code 10 with PDP"), or a learner's licence (no PDP possible): don't ask again.
      if (d.licence && /\bpdp\b|professional driving/i.test(text) && !/\b(no|without|not|cha|hayi|tjhe)\b[^,]*pdp/i.test(text)) {
        d.pdp = 'yes';
        return ask('transport');
      }
      if (/^Learner/.test(d.licence)) return ask('transport');
      return ask(needsPdpQuestion(d.licence) ? 'pdp' : 'transport');

    case 'pdp':
      if (isYes(text)) d.pdp = 'yes';
      else if (isNo(text)) d.pdp = 'no';
      else return say('yesNo');
      return ask('transport');

    case 'transport':
    case 'shifts':
    case 'relocate': {
      let v;
      if (isYes(text)) v = 'yes';
      else if (isNo(text)) v = 'no';
      else return say('yesNo');
      const key = { transport: 'ownTransport', shifts: 'shiftWork', relocate: 'relocate' }[s.step];
      d[key] = v;
      return ask({ transport: 'shifts', shifts: 'relocate', relocate: 'availability' }[s.step]);
    }

    case 'availability': {
      const b = /^(now|asap|manje|ngoku|hona jwale|hang-hang|immediately)$/i.test(clean(text)) ? null : bad({ max: 150 });
      if (b) return b;
      d.availability = text;
      return ask('references');
    }

    case 'references': {
      const b = bad({ optional: true, max: 600 });
      if (b) return b;
      d.references = isSkip(text) ? '' : text;
      if (s.editStop) return backToEditMenu(s);
      return finish(s);
    }

    case 'done':
      if (cmd('cv', text)) return paymentReply(s);
      if (cmd('job', text)) {
        if (changeWindow(s) === 'expired') return expiredReply(s);
        return ask('jobTarget');
      }
      if (cmd('letter', text)) {
        if (!s.paid && config.paymentMode !== 'free') return [{ text: t(L, 'letterPayFirst') }, ...paymentReply(s)];
        if (changeWindow(s) === 'expired') return expiredReply(s);
        return ask('letterJob');
      }
      return [{ text: t(L, 'doneAgain', { name: firstName(s) }) }, helpReply(L)];

    default:
      s.step = 'language';
      return [{ text: LANGUAGE_MENU }];
  }
}

async function finish(s) {
  s.step = 'done';
  delete s.editStop;
  delete s.newPersonOk;
  delete s.editChanged;
  const cv = await polishCv({ ...s.data, lang: s.lang });
  s.cv = cv; // the PDF is drawn from this whenever it's downloaded
  if (s.counted) bump(s.firstCvAt ? { versions: 1 } : { cvs: 1 });
  s.firstCvAt ||= new Date().toISOString(); // for the owner's stats page
  s.cvCount = (s.cvCount || 0) + 1;

  const L = lang(s);
  const preview =
    t(L, 'ready', { name: firstName(s) }) + '\n\n' +
    `*Profile:* ${cv.summary}\n\n` +
    (cv.experience.length ? `*Experience:* ${cv.experience.map((j) => j.title).join(', ')}\n` : '') +
    `*Skills:* ${cv.skills.slice(0, 6).join(', ')}\n\n` +
    t(L, 'jobTip') + '\n' +
    t(L, 'editTip') + '\n' +
    t(L, 'letterTip') + '\n' +
    (config.referrals && !s.paid && !s.referredBy ? t(L, 'shareTip', priceVars(s)) + '\n' : '') + '\n' +
    t(L, 'footer', { founder: FOUNDER });

  const replies = [{ text: preview }, ...paymentReply(s)];
  if (!s.tipsSent) {
    s.tipsSent = true;
    replies.push({ text: t(L, 'applyTips') });
  }
  return replies;
}

function firstName(s) {
  return (s.data.name || '').split(' ')[0] || 'there';
}

function titleCase(t) {
  return t
    .toLowerCase()
    .replace(/(^|[\s'-])(\p{L})/gu, (m, sep, ch) => sep + ch.toUpperCase());
}

function isSouthAfrican(text) {
  const x = text.trim().toLowerCase();
  return /^(south african|sa|rsa|south africa|mzansi)$/.test(x) || /ningizimu afrika|mzantsi afrika|afrika borwa|south afric/.test(x);
}

// "code 10" / "c1" / "10" -> "Code 10"
// "yes code 10", "I have code 14", "khodi 8", "EB", "learners code 8" -> "Code 10", "Code 14", "Code 8", "Code EB",
// "Learner's licence (Code 8)". Returns '' if no real licence code is in the answer.
function formatLicence(t) {
  const x = String(t || '').toLowerCase();
  const codes = [];
  for (const m of x.matchAll(/\b(ec1|ec|eb|c1|a1|code\s*[abc]|[abc](?=\s*(?:licen|code|$)))\b|\b(14|10|8|3|2|1)\b/g)) {
    const c = (m[1] || m[2]).replace(/^code\s*/, '').toUpperCase();
    if (!codes.includes(c)) codes.push(c);
  }
  const learner = /learner|leaner|lerner/.test(x);
  if (!codes.length) return learner ? "Learner's licence" : '';
  const list = codes.map((c) => `Code ${c}`).join(', ');
  return learner ? `Learner's licence (${list})` : list;
}

// A PDP is needed to drive professionally with Code 10 (C1) and heavier licences.
export function needsPdpQuestion(licence) {
  const x = String(licence || '').toLowerCase();
  const num = x.match(/\b(\d{1,2})\b/);
  if (num && Number(num[1]) >= 10) return true;
  return /\b(c1|c|ec1|ec|eb)\b/.test(x);
}

// South African ID: 13 digits = YYMMDD + 4 (gender sequence) + 1 (citizenship) + 1 + 1 check digit (Luhn).
export function checkSaId(raw) {
  const id = String(raw).replace(/\D/g, '');
  if (id.length !== 13) {
    return { ok: false, reasonKey: 'idLength', digits: id.length };
  }
  const yy = Number(id.slice(0, 2));
  const mm = Number(id.slice(2, 4));
  const dd = Number(id.slice(4, 6));
  const nowYY = new Date().getFullYear() % 100;
  const year = yy <= nowYY ? 2000 + yy : 1900 + yy;
  const date = new Date(Date.UTC(year, mm - 1, dd));
  if (mm < 1 || mm > 12 || date.getUTCMonth() !== mm - 1 || date.getUTCDate() !== dd) {
    return { ok: false, reasonKey: 'idDate' };
  }
  let sum = 0;
  for (let i = 0; i < 13; i++) {
    let n = Number(id[12 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  if (sum % 10 !== 0) return { ok: false, reasonKey: 'idCheck' };
  const dateOfBirth = date.toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return { ok: true, id, dateOfBirth };
}

// +27721234567 / 0721234567 -> 072 123 4567
export function formatSaPhone(raw) {
  let digits = String(raw).replace(/\D/g, '');
  if (digits.startsWith('27') && digits.length === 11) digits = '0' + digits.slice(2);
  if (digits.length === 10) return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  return raw;
}
