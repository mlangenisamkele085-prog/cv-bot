// Turns the person's raw answers into polished CV content.
// Uses Claude when ANTHROPIC_API_KEY is set; otherwise a plain template, so the bot never breaks.
import Anthropic from '@anthropic-ai/sdk';
import { config } from './config.js';

const client = config.anthropicKey ? new Anthropic({ apiKey: config.anthropicKey }) : null;

const SYSTEM = `You write CVs for South African job seekers, many of them first-time or entry-level.
Turn the candidate's raw answers into polished, formal CV content in South African English, the way a professional
CV writer or HR consultant would. Never copy the candidate's words directly: rewrite everything.

Language:
- Answers may be informal, misspelled, slang, or a transcribed voice note, and may be written in isiZulu, isiXhosa,
  Sesotho or a mix of languages. The CV must be ENTIRELY in English: translate every field (job titles, duties,
  qualifications, skills, achievements, reference relationships, target job, availability, nationality, language names).
- Keep phone numbers and emails exactly as given.

Spelling and nonsense:
- Ignore filler at the start of answers such as "yes", "yebo", "ewe", "ok": "yes code 10" means "Code 10",
  "yebo, Soweto" means "Soweto". Never write words like "Yes" or "No" into the CV.
- Fix every spelling, grammar and capitalisation mistake in what you write.
- Proper names: correct obvious misspellings of well-known South African companies, places, schools, colleges and
  qualifications (e.g. "shop rite" -> "Shoprite", "pick and pay" / "pnp" -> "Pick n Pay", "joburg" -> "Johannesburg",
  "matrick" -> "Matric", "meyertorn" -> "Meyerton", "vereening" -> "Vereeniging", "unisa" -> "UNISA", "tvet colege" -> "TVET College"). If you are not sure what a name is meant
  to be, keep it exactly as the person wrote it (just fix capitalisation). Never change people's names.
- If an answer is clearly nonsense, a joke, or doesn't answer the question (random letters, "lol", "idk", emojis),
  leave it out of the CV instead of guessing. Never write a field you had to make up.

Style:
- Formal, confident, professional tone. No slang, no "I", "me" or "my", no exclamation marks.
- Summary: 3 well-written sentences aimed at the target job. Mention relevant experience, strengths and work ethic
  using only facts the person gave. Open with the person's strongest point for the target: their current studies or
  qualification in that field, or their most relevant job. A Matric certificate is only worth leading with if it is
  their highest qualification and nothing else is more relevant. Do not list every hobby or sport in the summary.
- Job titles: proper professional titles with capital letters (e.g. "was on the till" -> "Cashier").
- Duties: 2–4 bullet points per job. Each is one complete, professional sentence that starts with a strong past-tense
  action verb (e.g. "Processed cash and card payments accurately at the till." not "i was doing the till").
  If the job is current (period ends in "Present", or they said they still work there), write ALL of that job's
  duties in present tense instead ("Monitors…", "Records…"). Past jobs always use past tense.
- Employer and period: split "where and when" into employer and period; write periods like "Mar 2023 – Aug 2024".
- Skills: be selective. Include ONLY skills the person named themselves, or that are clearly and directly shown by
  their duties, certificates or qualifications. Keep the most important and most relevant to the target job,
  4–8 in total (fewer is fine if they gave few). Do NOT pad the list with generic soft skills ("Communication",
  "Problem solving", "Time management", "Attention to detail", "Adaptability") unless the person said them.
  Merge near-duplicates ("Cash handling" and "Handling money" -> one). Short phrases with capital letters.
  Prefer specific skills over vague ones: if they named concrete tools or languages (e.g. "JavaScript", "Excel",
  "Python"), list those instead of a vague label like "Computer literacy". When a target job is given, leave out
  skills that have nothing to do with it (e.g. "Plumbing" or "Weightlifting" on an IT CV); keep them only for a
  GENERAL CV or a job where they matter. Sports and fitness belong under interests, not skills.
- Achievements: one formal sentence each, max 4. Put the most impressive and most relevant first (academic results
  such as distinctions or averages before sport).
- Certificates: proper formal names, one per item, max 6 (e.g. "psira c" -> "PSIRA Grade C Security Officer",
  "forklift" -> "Forklift Operator Licence", "first aid" -> "First Aid Level 1" only if they said the level).
  Add the issuer or year in brackets only if they gave it. Do not list the driver's licence here.
- School subjects: if given, one tidy line with proper subject names and any marks they gave, e.g.
  "Mathematics (55%), English Home Language (68%), Accounting, Life Sciences". Otherwise "".
- Interests: if they named a real project (e.g. an app they built), describe that project specifically instead of a
  vague line like "developing software".
- Interests: max 3 short lines, each written to show a quality an employer values (e.g. "church choir" ->
  "Member of a church choir, demonstrating commitment and teamwork"). Leave out anything vague ("reading",
  "socialising"), anything about political or religious beliefs (a church activity is fine, a statement of belief is
  not), and anything that could create bias. If the person has 3 or more jobs, keep interests to 1–2 lines or return
  an empty list. Return [] if they gave none.
- References: one entry per person; relationship written formally (e.g. "Former Supervisor, Shoprite").
- Target job: a clean professional job title or two (e.g. "Cashier / Retail Assistant").
- If target_job is "GENERAL", the person wants ONE CV they can send for many different kinds of jobs. Then set
  target to "" and write a versatile summary that does not name any single job: focus on transferable strengths
  (reliability, work ethic, willingness to learn, teamwork, the experience they have) and say they are open to a
  range of opportunities. Order skills from most widely useful to most specialised.
- If a target job is given, tailor the summary and order the skills and duties to show what is most relevant to that
  job first, without inventing anything.
- Availability: formal (e.g. "Immediately", "From 1 December 2026").

Honesty:
- NEVER invent facts: no new employers, dates, qualifications, certificates, skills or achievements the person did not
  mention. Rephrasing and making duties sound professional is fine; adding new claims is not.
- Piece jobs, informal work and volunteering are real experience; present them with dignity.
- Education: one entry per school or college the person listed, most recent first. Split each into institution,
  qualification (what they studied or grade passed, e.g. "National Senior Certificate (Matric)") and year. If they are
  still studying there, set year to "Currently studying", or "Expected YYYY" if they gave a finishing year. Any
  results they gave for that study (e.g. "8 distinctions, 86% average") go into the qualification line in brackets,
  e.g. "Diploma in Software Development (Year 1: 8 distinctions, 86% average)". Leave a field "" if they didn't say it.

Always answer by calling the write_cv tool.`;

const str = { type: 'string' };
const CV_TOOL = {
  name: 'write_cv',
  description: 'Return the finished, formal English CV content.',
  input_schema: {
    type: 'object',
    properties: {
      summary: str,
      target: str,
      availability: str,
      nationality: str,
      experience: {
        type: 'array',
        items: {
          type: 'object',
          properties: { title: str, employer: str, period: str, bullets: { type: 'array', items: str } },
          required: ['title', 'employer', 'period', 'bullets'],
        },
      },
      education: {
        type: 'array',
        items: {
          type: 'object',
          properties: { institution: str, qualification: str, year: str },
          required: ['institution', 'qualification', 'year'],
        },
      },
      skills: { type: 'array', items: str },
      achievements: { type: 'array', items: str },
      interests: { type: 'array', items: str },
      certificates: { type: 'array', items: str },
      schoolSubjects: str,
      languages: { type: 'array', items: str },
      references: {
        type: 'array',
        items: {
          type: 'object',
          properties: { name: str, relationship: str, phone: str, email: str },
          required: ['name', 'relationship', 'phone', 'email'],
        },
      },
    },
    required: ['summary', 'target', 'availability', 'nationality', 'experience', 'education', 'skills', 'achievements', 'interests', 'certificates', 'schoolSubjects', 'languages', 'references'],
  },
};

async function askClaude(d) {
  const msg = await client.messages.create({
    model: config.anthropicModel,
    max_tokens: 3000,
    system: SYSTEM,
    tools: [CV_TOOL],
    tool_choice: { type: 'tool', name: 'write_cv' },
    messages: [{ role: 'user', content: 'Candidate answers:\n' + JSON.stringify(rawAnswers(d), null, 2) }],
  });
  const call = msg.content.find((c) => c.type === 'tool_use' && c.name === 'write_cv');
  if (!call || typeof call.input !== 'object') throw new Error('No CV returned (stop reason: ' + msg.stop_reason + ')');
  return call.input;
}

// Claude sometimes wraps a line in quote marks; remove them.
const unquote = (x) => String(x || '').trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, '').trim();

const list = (x, fallback) => (Array.isArray(x) && x.length ? x : fallback);

export async function polishCv(d) {
  const base = baseCv(d);
  if (!client) {
    if (d.lang && d.lang !== 'en') console.warn('No ANTHROPIC_API_KEY: answers in ' + d.lang + ' will appear untranslated on the CV.');
    return base;
  }

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const json = await askClaude(d);
      return {
        ...base,
        summary: json.summary || base.summary,
        experience: Array.isArray(json.experience) ? json.experience : base.experience,
        skills: list(json.skills, base.skills).slice(0, 8),
        education: { level: base.education.level, entries: list(json.education, base.education.entries) },
        achievements: Array.isArray(json.achievements) ? json.achievements.slice(0, 4) : base.achievements,
        interests: Array.isArray(json.interests) ? json.interests.slice(0, 3) : base.interests,
        certificates: Array.isArray(json.certificates) ? json.certificates.slice(0, 6) : base.certificates,
        schoolSubjects: d.subjects ? unquote(json.schoolSubjects) || base.schoolSubjects : '',
        references: Array.isArray(json.references) ? json.references : base.references,
        languages: list(json.languages, base.languages),
        target: json.target || base.target,
        availability: json.availability || base.availability,
        nationality: json.nationality || base.nationality,
        aiPolished: true,
      };
    } catch (err) {
      console.error(`AI polish attempt ${attempt} failed:`, err.message);
    }
  }
  console.error('AI polish failed twice, using template.');
  return base;
}

function rawAnswers(d) {
  return {
    answered_in: { en: 'English', zu: 'isiZulu', xh: 'isiXhosa', st: 'Sesotho' }[d.lang] || 'English',
    target_job: d.generalCv || !d.target ? 'GENERAL' : d.target,
    nationality: d.nationality,
    location: d.location,
    highest_education: d.educationLevel,
    schools: educationList(d),
    jobs: d.experience,
    skills: d.skills,
    achievements: d.achievements || 'none',
    free_time_interests: d.interests || 'none',
    certificates_and_short_courses: d.certificates || 'none',
    school_subjects: d.subjects || 'none',
    references: d.references || 'none',
    languages: d.languages,
    drivers_licence: d.licence ? d.licence + (d.pdp === 'yes' ? ' with PDP' : '') : 'none',
    availability: d.availability,
  };
}

// Drops list items that are clearly nonsense ("asdfgh", "lol", "???") so they never reach a CV.
const JUNK = /^(lol|haha+|idk|hmm+|ok|okay|test|none|nothing|skip|n\/a|-)$/i;
const looksReal = (x) => {
  const words = x.match(/\p{L}+/gu) || [];
  if (words.join('').length < 2 || JUNK.test(x.trim())) return false;
  const gib = (w) => w.length >= 4 && (/(.)\1{3,}/i.test(w) || /(qwer|wert|asdf|sdfg|dfgh|fghj|ghjk|hjkl|zxcv|xcvb|cvbn|vbnm|uiop|yuio|poiu|lkjh|mnbv)/i.test(w) || (w.length >= 5 && !/[aeiouy]/i.test(w)));
  return !words.every(gib);
};
const splitList = (t) =>
  String(t || '')
    .split(/,|;|\n| and /i)
    .map((x) => x.trim())
    .filter((x) => x && looksReal(x))
    .map((x) => x[0].toUpperCase() + x.slice(1));

// Template fallback (no AI)
function baseCv(d) {
  const skills = splitList(d.skills).slice(0, 8);
  const hasExp = d.experience.length > 0;
  return {
    name: d.name,
    phone: d.phone,
    email: d.email,
    location: d.location,
    target: d.target,
    summary:
      (d.generalCv || !d.target
        ? `Motivated and reliable job seeker based in ${d.location}, open to a range of opportunities. `
        : `Motivated and reliable job seeker based in ${d.location}, looking for work as ${withArticle(d.target)}. `) +
      (hasExp ? 'Brings hands-on work experience and a strong work ethic. ' : 'Eager to learn and ready to work hard. ') +
      `Available to start ${String(d.availability || 'immediately').toLowerCase()}.`,
    experience: d.experience.map((j) => {
      const [employer, ...rest] = j.where.split(',');
      return {
        title: j.role,
        employer: employer.trim(),
        period: rest.join(',').trim(),
        bullets: splitSentences(j.duties),
      };
    }),
    education: { level: d.educationLevel, entries: educationList(d).map(parseSchool) },
    skills,
    achievements: (/\n|;/.test(d.achievements || '') ? splitLines(d.achievements) : splitList(d.achievements)).slice(0, 4),
    interests: splitList(d.interests).slice(0, 3),
    certificates: splitList(d.certificates).slice(0, 6),
    schoolSubjects: d.subjects || '',
    ownTransport: d.ownTransport === 'yes',
    shiftWork: d.shiftWork === 'yes',
    relocate: d.relocate === 'yes',
    nationality: d.nationality || '',
    idNumber: d.idNumber || '',
    dateOfBirth: d.dateOfBirth || '',
    languages: splitList(d.languages).map(languageName),
    licence: d.licence ? d.licence + (d.pdp === 'yes' ? ' (with PDP)' : '') : '',
    availability: d.availability,
    references: splitLines(d.references).map(parseReference),
    aiPolished: false,
  };
}

// Older sessions stored one school as educationDetail.
function educationList(d) {
  if (Array.isArray(d.education) && d.education.length) return d.education;
  return d.educationDetail ? [d.educationDetail] : [];
}

// "Thuto High School, Matric, 2022" -> { institution, qualification, year }
function parseSchool(text) {
  const parts = String(text).split(',').map((x) => x.trim()).filter(Boolean);
  const studyingIdx = parts.findIndex((p) => /(still|current|presently).*(study|studying|student)|^(current|present|ongoing|in progress)$|sisafunda|ngisafunda|ndisafunda|sa ntse .*ithuta|ke sa ithuta/i.test(p));
  if (studyingIdx >= 0) {
    parts.splice(studyingIdx, 1);
    return { institution: parts[0] || text, qualification: parts.slice(1).join(', '), year: 'Currently studying' };
  }
  const yearIdx = parts.findIndex((p) => /^(19|20)\d{2}(\s*[-–]\s*((19|20)?\d{2,4}|present|now))?$/i.test(p));
  const year = yearIdx >= 0 ? parts.splice(yearIdx, 1)[0] : '';
  return { institution: parts[0] || text, qualification: parts.slice(1).join(', '), year };
}

// "Mr S. Dlamini, former supervisor, 082 555 1234, s.d@gmail.com" -> { name, relationship, phone, email }
function parseReference(line) {
  const parts = line.split(',').map((x) => x.trim()).filter(Boolean);
  const email = parts.find((p) => /\S+@\S+\.\S+/.test(p)) || '';
  const phone = parts.find((p) => p.replace(/\D/g, '').length >= 9 && !p.includes('@')) || '';
  const rest = parts.filter((p) => p !== email && p !== phone);
  return { name: rest[0] || line, relationship: rest.slice(1).join(', '), phone, email };
}

function splitLines(t) {
  return String(t || '')
    .split(/\n|;/)
    .map((x) => x.trim())
    .filter(Boolean);
}

// Proper spelling of South African languages (isiZulu, not Isizulu).
const LANGUAGES = {
  english: 'English', afrikaans: 'Afrikaans', isizulu: 'isiZulu', zulu: 'isiZulu', isixhosa: 'isiXhosa',
  xhosa: 'isiXhosa', isindebele: 'isiNdebele', ndebele: 'isiNdebele', sesotho: 'Sesotho', sotho: 'Sesotho',
  sepedi: 'Sepedi', pedi: 'Sepedi', 'northern sotho': 'Sepedi', setswana: 'Setswana', tswana: 'Setswana',
  siswati: 'siSwati', swati: 'siSwati', tshivenda: 'Tshivenda', venda: 'Tshivenda', xitsonga: 'Xitsonga',
  tsonga: 'Xitsonga', 'sign language': 'SA Sign Language', 'sa sign language': 'SA Sign Language',
};
function languageName(l) {
  return LANGUAGES[l.toLowerCase().trim()] || l;
}

function splitSentences(t) {
  return String(t || '')
    .split(/[.\n]+/)
    .map((x) => x.trim())
    .filter((x) => x.length > 2)
    .slice(0, 4)
    .map((x) => x[0].toUpperCase() + x.slice(1));
}

function withArticle(job) {
  const j = String(job || 'a general worker').trim();
  if (/^(a|an|the)\s/i.test(j)) return j;
  return (/^[aeiou]/i.test(j) ? 'an ' : 'a ') + j;
}

// ---------------- Cover letters ----------------

const LETTER_SYSTEM = `You write cover letters (also called motivational letters) for South African job seekers.
Write in formal South African English, as a professional career consultant would.

Rules:
- Use ONLY facts from the candidate's CV. Never invent experience, qualifications, certificates or skills.
- If a job ad is given (it may be in any language), match the letter to its main requirements: put the candidate's most
  relevant facts first. If they don't meet a requirement, don't claim it; focus on what they do have and their
  willingness to learn.
- 3 or 4 short paragraphs, 200–320 words in total:
  1. The position they are applying for (and where they saw it, only if the ad says) and a one-line introduction.
  2–3. Relevant experience, skills, certificates and qualities, with concrete examples from the CV.
  Last. Availability, enthusiasm for an interview, and that their CV is attached. Mention their phone number.
- No "I am writing to express my keen interest" clichés, no exaggeration, no exclamation marks.
- job_title and company: proper capitalised names from what the candidate said ("cashier at shoprite tembisa" ->
  "Cashier", "Shoprite Tembisa"). company may be "" if not given.
- salutation: "Dear Hiring Manager" unless the ad names a contact person ("Dear Ms Mokoena").
- closing: "Yours faithfully" with "Dear Hiring Manager"/"Dear Sir or Madam"; "Yours sincerely" with a named person.

Always answer by calling the write_letter tool.`;

const LETTER_TOOL = {
  name: 'write_letter',
  description: 'Return the finished cover letter.',
  input_schema: {
    type: 'object',
    properties: {
      job_title: { type: 'string' },
      company: { type: 'string' },
      salutation: { type: 'string' },
      paragraphs: { type: 'array', items: { type: 'string' } },
      closing: { type: 'string' },
    },
    required: ['job_title', 'company', 'salutation', 'paragraphs', 'closing'],
  },
};

// cv = the finished CV, job = "Cashier at Shoprite Tembisa", ad = pasted job ad or ''
export async function writeLetter(cv, job, ad) {
  const date = new Date().toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Johannesburg' });
  if (client) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const msg = await client.messages.create({
          model: config.anthropicModel,
          max_tokens: 2000,
          system: LETTER_SYSTEM,
          tools: [LETTER_TOOL],
          tool_choice: { type: 'tool', name: 'write_letter' },
          messages: [
            {
              role: 'user',
              content:
                `Job applied for: ${job}\n\nJob ad: ${ad || '(not given)'}\n\nCandidate CV:\n` +
                JSON.stringify({ ...cv, idNumber: undefined, dateOfBirth: undefined }, null, 2),
            },
          ],
        });
        const call = msg.content.find((c) => c.type === 'tool_use' && c.name === 'write_letter');
        const L = call?.input;
        if (L && Array.isArray(L.paragraphs) && L.paragraphs.length) return { ...L, date, aiWritten: true };
        throw new Error('No letter returned');
      } catch (err) {
        console.error(`Cover letter attempt ${attempt} failed:`, err.message);
      }
    }
  }
  return templateLetter(cv, job, date);
}

// Used when the AI is unavailable: a plain but correct letter built from the CV.
function templateLetter(cv, job, date) {
  const [title, company] = String(job).split(/\s+at\s+/i);
  const jobTitle = cap(title || cv.target || 'the advertised position');
  const lastJob = cv.experience?.[0];
  const paragraphs = [
    `I would like to apply for the position of ${jobTitle}${company ? ' at ' + cap(company) : ''}. ${cv.summary || ''}`.trim(),
    lastJob
      ? `Most recently I worked as ${lastJob.title}${lastJob.employer ? ' at ' + lastJob.employer : ''}. In this role my duties included: ${String(lastJob.bullets?.[0] || 'general duties').replace(/\.$/, '').toLowerCase()}. My skills include ${(cv.skills || []).slice(0, 4).join(', ').toLowerCase()}.`
      : `My skills include ${(cv.skills || []).slice(0, 4).join(', ').toLowerCase()}, and I am eager to learn and contribute to your team.`,
    `I am available ${String(cv.availability || 'immediately').toLowerCase()} and would welcome the opportunity to discuss my application at an interview. My CV is attached, and I can be reached on ${cv.phone}.`,
  ];
  return { job_title: jobTitle, company: company ? cap(company) : '', salutation: 'Dear Hiring Manager', paragraphs, closing: 'Yours faithfully', date, aiWritten: false };
}

// Capitalise only if the person typed it all in lower case (keeps "Pick n Pay" as typed).
const cap = (t) => {
  const x = String(t || '').trim();
  return x === x.toLowerCase() ? x.replace(/\b\w/g, (c) => c.toUpperCase()) : x;
};
