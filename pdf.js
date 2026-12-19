// One-page A4 CV: modern two-column layout that still reads well for South African HR teams and
// applicant-tracking systems (real text, no photo, no tables, standard fonts).
//
//  ┌──────────────────────────────────────────┐
//  │  NAME / target job / contact   (header)  │
//  ├────────────┬─────────────────────────────┤
//  │ Personal   │ Profile                     │
//  │ Skills     │ Work Experience             │
//  │ Languages  │ Education                   │
//  │ Licence    │ Achievements / References   │
//  └────────────┴─────────────────────────────┘
import PDFDocument from 'pdfkit';

const NAVY = '#1F3A5F';
const GOLD = '#E8A317';
const TEXT = '#1F2328';
const MUTED = '#5B6573';
const SIDE_BG = '#F1F4F8';
const LINE = '#D5DEE8';

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const SIDE_W = 182;
const PAD = 22; // inner padding
const MAIN_X = SIDE_W + 24;
const MAIN_W = PAGE_W - MAIN_X - 34;
const SIDE_X = PAD;
const SIDE_TW = SIDE_W - PAD * 2;
const BOTTOM = PAGE_H - 30;

// Draws the CV as a PDF (in memory). If the content doesn't fit on one page it re-renders tighter.
export async function renderPdf(cv) {
  let result;
  for (const scale of [1, 0.94, 0.88, 0.82, 0.76, 0.7]) {
    result = await render(cv, scale);
    if (result.fits) break;
  }
  return result.buffer;
}

// If the chosen "highest" level is still being studied, show the highest FINISHED one instead,
// e.g. "Matric (NSC) – Diploma in progress", so readers don't think the person has graduated.
const inProgress = (y) => /studying|present|current|expected|progress/i.test(y || '');
function highestLabel(level, schools) {
  const lv = String(level || '').toLowerCase().split(/[\s(/]/)[0];
  const open = schools.find((e) => inProgress(e.year) && lv && (e.qualification || '').toLowerCase().includes(lv));
  if (!open) return level;
  const done = schools.find((e) => !inProgress(e.year) && (e.qualification || e.institution));
  const doneName = done ? (done.qualification || '').replace(/\s*\(.*\)\s*$/, '') || 'Matric' : '';
  return doneName ? `${doneName} – ${level} in progress` : `${level} (in progress)`;
}

let S = 1; // current scale for fonts and spacing
const z = (n) => n * S;

function render(cv, scale) {
  S = scale;
  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: 0, left: 0, right: 0, bottom: 0 },
    info: { Title: `CV – ${cv.name}`, Author: cv.name },
  });
  const chunks = [];
  let pages = 1;
  doc.on('data', (c) => chunks.push(c));
  doc.on('pageAdded', () => pages++);

  // ---------- Header ----------
  const contact = [cv.phone, cv.email, cv.location].filter(Boolean);
  doc.font('Helvetica-Bold').fontSize(z(25));
  const nameH = doc.heightOfString(cv.name || '', { width: PAGE_W - 68 });
  const headerH = z(34) + nameH + (cv.target ? z(20) : 0) + z(30);
  doc.rect(0, 0, PAGE_W, headerH).fill(NAVY);
  doc.rect(0, headerH, PAGE_W, z(4)).fill(GOLD);

  let y = z(30);
  doc.fillColor('#FFFFFF').text(cv.name || '', 34, y, { width: PAGE_W - 68, characterSpacing: 0.5 });
  y += nameH + z(4);
  if (cv.target) {
    doc.font('Helvetica').fontSize(z(12.5)).fillColor(GOLD).text(capitalise(cv.target), 34, y, { width: PAGE_W - 68 });
    y += z(20);
  }
  doc.font('Helvetica').fontSize(z(9.5)).fillColor('#DCE4EE').text(contact.join('     •     '), 34, y + z(2), { width: PAGE_W - 68 });

  // ---------- Sidebar ----------
  const top = headerH + z(4);
  doc.rect(0, top, SIDE_W, PAGE_H - top).fill(SIDE_BG);

  let sy = top + z(22);
  const personal = [
    ['Nationality', cv.nationality],
    ['ID number', formatId(cv.idNumber)],
    ['Date of birth', cv.dateOfBirth],
    ['Availability', cv.availability],
    ['Own transport', cv.ownTransport ? 'Yes' : ''],
    ['Working hours', cv.shiftWork ? 'Shifts, weekends & public holidays' : ''],
    ['Relocation', cv.relocate ? 'Willing to relocate' : ''],
  ].filter(([, v]) => v);
  if (personal.length) {
    sy = sideHeading(doc, 'Personal Details', sy);
    for (const [k, v] of personal) {
      doc.font('Helvetica').fontSize(z(8)).fillColor(MUTED).text(k.toUpperCase(), SIDE_X, sy, { width: SIDE_TW, characterSpacing: 0.6 });
      sy = doc.y + z(1);
      doc.font('Helvetica-Bold').fontSize(z(9.5)).fillColor(TEXT).text(v, SIDE_X, sy, { width: SIDE_TW });
      sy = doc.y + z(7);
    }
  }

  if (cv.skills?.length) {
    sy = sideHeading(doc, 'Skills', sy + z(6));
    for (const sk of cv.skills) sy = sideBullet(doc, sk, sy);
  }

  if (cv.languages?.length) {
    sy = sideHeading(doc, 'Languages', sy + z(10));
    for (const l of cv.languages) sy = sideBullet(doc, l, sy);
  }

  sy = sideHeading(doc, "Driver's Licence", sy + z(10));
  doc.font('Helvetica').fontSize(z(9.5)).fillColor(TEXT).text(cv.licence || 'None', SIDE_X, sy, { width: SIDE_TW });
  sy = doc.y;

  if (cv.interests?.length) {
    sy = sideHeading(doc, 'Interests', sy + z(16));
    for (const it of cv.interests) sy = sideBullet(doc, it, sy) + z(2);
  }

  // ---------- Main column ----------
  let my = top + z(22);

  if (cv.summary) {
    my = mainHeading(doc, 'Profile', my);
    doc.font('Helvetica').fontSize(z(10)).fillColor(TEXT).text(cv.summary, MAIN_X, my, { width: MAIN_W, lineGap: z(2.2) });
    my = doc.y + z(14);
  }

  if (cv.experience?.length) {
    my = mainHeading(doc, 'Work Experience', my);
    cv.experience.forEach((job, i) => {
      if (i) my += z(9);
      // title (left) and period (right) on one line
      doc.font('Helvetica').fontSize(z(9)).fillColor(MUTED);
      const periodW = job.period ? doc.widthOfString(job.period) + 4 : 0;
      doc.font('Helvetica-Bold').fontSize(z(10.5)).fillColor(TEXT).text(job.title || '', MAIN_X, my, { width: MAIN_W - periodW - 8 });
      const afterTitle = doc.y;
      if (job.period) doc.font('Helvetica').fontSize(z(9)).fillColor(MUTED).text(job.period, MAIN_X, my + z(1), { width: MAIN_W, align: 'right' });
      my = afterTitle + z(1);
      if (job.employer) {
        doc.font('Helvetica-Oblique').fontSize(z(9.5)).fillColor(NAVY).text(job.employer, MAIN_X, my, { width: MAIN_W });
        my = doc.y + z(3);
      }
      for (const b of job.bullets || []) my = mainBullet(doc, b, my);
    });
    my += z(14);
  }

  const edu = cv.education || {};
  const schools = edu.entries || (edu.detail ? [{ institution: edu.detail, qualification: '', year: '' }] : []);
  if (edu.level || schools.length) {
    my = mainHeading(doc, 'Education', my);
    if (edu.level) {
      doc.font('Helvetica').fontSize(z(9)).fillColor(MUTED).text('HIGHEST QUALIFICATION:  ', MAIN_X, my, { continued: true, characterSpacing: 0.5 });
      doc.font('Helvetica-Bold').fontSize(z(9.5)).fillColor(TEXT).text(highestLabel(edu.level, schools), { characterSpacing: 0 });
      my = doc.y + z(6);
    }
    schools.forEach((e, i) => {
      if (i) my += z(6);
      doc.font('Helvetica').fontSize(z(9));
      const yearW = e.year ? doc.widthOfString(e.year) + 4 : 0;
      doc.font('Helvetica-Bold').fontSize(z(10)).fillColor(TEXT).text(e.institution || '', MAIN_X, my, { width: MAIN_W - yearW - 8 });
      const after = doc.y;
      if (e.year) doc.font('Helvetica').fontSize(z(9)).fillColor(MUTED).text(e.year, MAIN_X, my + z(1), { width: MAIN_W, align: 'right' });
      my = after + z(1);
      if (e.qualification) {
        doc.font('Helvetica').fontSize(z(9.5)).fillColor(MUTED).text(e.qualification, MAIN_X, my, { width: MAIN_W });
        my = doc.y;
      }
    });
    if (cv.schoolSubjects) {
      my += z(5);
      doc.font('Helvetica-Bold').fontSize(z(9.5)).fillColor(TEXT).text('School subjects: ', MAIN_X, my, { width: MAIN_W, continued: true });
      doc.font('Helvetica').fillColor(MUTED).text(cv.schoolSubjects);
      my = doc.y;
    }
    my += z(14);
  }

  if (cv.certificates?.length) {
    my = mainHeading(doc, 'Certificates & Licences', my);
    for (const c of cv.certificates) my = mainBullet(doc, c, my);
    my += z(14);
  }

  if (cv.achievements?.length) {
    my = mainHeading(doc, 'Achievements', my);
    for (const a of cv.achievements) my = mainBullet(doc, a, my);
    my += z(14);
  }

  my = mainHeading(doc, 'References', my);
  const refs = Array.isArray(cv.references) ? cv.references : cv.references ? [{ name: cv.references }] : [];
  if (!refs.length) {
    doc.font('Helvetica').fontSize(z(10)).fillColor(TEXT).text('Available on request.', MAIN_X, my, { width: MAIN_W });
    my = doc.y;
  }
  // two references side by side when there's room
  const colW = refs.length > 1 ? (MAIN_W - 14) / 2 : MAIN_W;
  let rowBottom = my;
  refs.forEach((r, i) => {
    const x = MAIN_X + (refs.length > 1 ? (i % 2) * (colW + 14) : 0);
    if (i && i % 2 === 0) my = rowBottom + z(8);
    let ry = my;
    doc.font('Helvetica-Bold').fontSize(z(10)).fillColor(TEXT).text(r.name || '', x, ry, { width: colW });
    ry = doc.y;
    if (r.relationship) {
      doc.font('Helvetica').fontSize(z(9)).fillColor(NAVY).text(r.relationship, x, ry, { width: colW });
      ry = doc.y;
    }
    for (const c of [r.phone, r.email].filter(Boolean)) {
      doc.font('Helvetica').fontSize(z(9)).fillColor(MUTED).text(c, x, ry, { width: colW });
      ry = doc.y;
    }
    rowBottom = Math.max(rowBottom, ry);
  });
  my = rowBottom;

  const fits = pages === 1 && Math.max(my, sy) <= BOTTOM;
  doc.end();
  return new Promise((resolve, reject) => {
    doc.on('end', () => resolve({ buffer: Buffer.concat(chunks), pages, fits }));
    doc.on('error', reject);
  });
}

function sideHeading(doc, title, y) {
  doc.font('Helvetica-Bold').fontSize(z(10)).fillColor(NAVY).text(title.toUpperCase(), SIDE_X, y, { width: SIDE_TW, characterSpacing: 1 });
  const ly = doc.y + z(3);
  doc.rect(SIDE_X, ly, z(26), z(2)).fill(GOLD);
  return ly + z(9);
}

function mainHeading(doc, title, y) {
  doc.font('Helvetica-Bold').fontSize(z(11.5)).fillColor(NAVY).text(title.toUpperCase(), MAIN_X, y, { width: MAIN_W, characterSpacing: 1.2 });
  const ly = doc.y + z(3);
  doc.moveTo(MAIN_X, ly).lineTo(MAIN_X + MAIN_W, ly).lineWidth(0.7).strokeColor(LINE).stroke();
  doc.rect(MAIN_X, ly - 0.8, z(34), z(2.2)).fill(GOLD);
  return ly + z(9);
}

function sideBullet(doc, text, y) {
  doc.circle(SIDE_X + 2.5, y + z(4.6), z(1.8)).fill(GOLD);
  doc.font('Helvetica').fontSize(z(9.5)).fillColor(TEXT).text(text, SIDE_X + 11, y, { width: SIDE_TW - 11 });
  return doc.y + z(3);
}

function mainBullet(doc, text, y) {
  doc.circle(MAIN_X + 3, y + z(4.8), z(1.7)).fill(NAVY);
  doc.font('Helvetica').fontSize(z(9.8)).fillColor(TEXT).text(text, MAIN_X + 12, y, { width: MAIN_W - 12, lineGap: z(1.2) });
  return doc.y + z(2.5);
}

// 0001015800086 -> 000101 5800 08 6 (easier to read)
function formatId(id) {
  const d = String(id || '').replace(/\s/g, '');
  return /^\d{13}$/.test(d) ? `${d.slice(0, 6)} ${d.slice(6, 10)} ${d.slice(10, 12)} ${d.slice(12)}` : id || '';
}

function capitalise(t) {
  return String(t).charAt(0).toUpperCase() + String(t).slice(1);
}

// ---------------- Cover letter (matches the CV design) ----------------
export async function renderLetterPdf(cv, letter) {
  S = 1;
  const doc = new PDFDocument({ size: 'A4', margins: { top: 0, left: 0, right: 0, bottom: 0 }, info: { Title: `Cover letter – ${cv.name}`, Author: cv.name } });
  const chunks = [];
  doc.on('data', (c) => chunks.push(c));

  // Header band, same as the CV
  const X = 60;
  const W = PAGE_W - X * 2;
  doc.font('Helvetica-Bold').fontSize(22);
  const nameH = doc.heightOfString(cv.name || '', { width: W });
  const headerH = 28 + nameH + 22 + 24;
  doc.rect(0, 0, PAGE_W, headerH).fill(NAVY);
  doc.rect(0, headerH, PAGE_W, 4).fill(GOLD);
  doc.fillColor('#FFFFFF').text(cv.name || '', X, 28, { width: W, characterSpacing: 0.5 });
  const contact = [cv.phone, cv.email, cv.location].filter(Boolean).join('     •     ');
  doc.font('Helvetica').fontSize(9.5).fillColor('#DCE4EE').text(contact, X, 28 + nameH + 8, { width: W });

  let y = headerH + 36;
  doc.font('Helvetica').fontSize(10.5).fillColor(TEXT).text(letter.date, X, y, { width: W });
  y = doc.y + 16;
  doc.font('Helvetica-Bold').text('The Hiring Manager', X, y, { width: W });
  if (letter.company) doc.font('Helvetica').text(letter.company, X, doc.y, { width: W });
  y = doc.y + 18;

  doc.font('Helvetica-Bold').fontSize(10.5).fillColor(NAVY)
    .text(`RE: APPLICATION FOR THE POSITION OF ${String(letter.job_title || '').toUpperCase()}`, X, y, { width: W });
  y = doc.y + 3;
  doc.rect(X, y, 34, 2.2).fill(GOLD);
  y += 16;

  doc.font('Helvetica').fontSize(10.5).fillColor(TEXT).text(`${letter.salutation || 'Dear Hiring Manager'},`, X, y, { width: W });
  y = doc.y + 10;
  for (const p of letter.paragraphs || []) {
    doc.text(p, X, y, { width: W, lineGap: 3, align: 'left' });
    y = doc.y + 10;
  }
  y += 6;
  doc.text(`${letter.closing || 'Yours faithfully'},`, X, y, { width: W });
  y = doc.y + 30;
  doc.font('Helvetica-Bold').text(cv.name || '', X, y, { width: W });
  doc.font('Helvetica').fontSize(9.5).fillColor(MUTED).text([cv.phone, cv.email].filter(Boolean).join('  |  '), X, doc.y + 2, { width: W });

  doc.end();
  return new Promise((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });
}
