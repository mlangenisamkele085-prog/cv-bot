// Everything the bot says, in English, isiZulu, isiXhosa and Sesotho.
// The CV itself is always written in English (see ai.js).
// Placeholders like {name} are filled in by t().
//
// Translations should be checked by a fluent speaker of each language before going public.

export const LANGS = ['en', 'zu', 'xh', 'st'];

export const LANGUAGE_MENU =
  '🌍 Choose your language / Khetha ulimi / Khetha ulwimi / Kgetha puo:\n\n' +
  '1. English\n2. isiZulu\n3. isiXhosa\n4. Sesotho\n\n' +
  'Reply with a number (1–4).';

// "1", "zulu", "isizulu" ... -> 'zu'
export function parseLanguage(text) {
  const x = String(text || '').trim().toLowerCase();
  if (/^(1|english|eng|isingisi|isingesi|senyesemane)$/.test(x)) return 'en';
  if (/^(2|zulu|isizulu|sezulu)$/.test(x)) return 'zu';
  if (/^(3|xhosa|isixhosa|sexhosa)$/.test(x)) return 'xh';
  if (/^(4|sotho|sesotho|southern sotho|isisuthu|isisotho)$/.test(x)) return 'st';
  return null;
}

// The local word for YES / NO / SKIP shown in each language (English words always work too).
export const WORDS = {
  en: { yes: 'YES', no: 'NO', skip: 'SKIP' },
  zu: { yes: 'YEBO', no: 'CHA', skip: 'DLULA' },
  xh: { yes: 'EWE', no: 'HAYI', skip: 'TSIBA' },
  st: { yes: 'E', no: 'TJHE', skip: 'FETA' },
};

// Education levels shown to the user. The CV always uses the English label.
export const EDUCATION_LABELS = {
  en: ['Grade 9 or lower', 'Grade 10–11', 'Matric (Grade 12)', 'Certificate / N-level / TVET', 'Diploma', 'Degree'],
  zu: ['Ibanga lesi-9 noma ngaphansi', 'Ibanga le-10–11', 'UMatikuletsheni (Ibanga le-12)', 'Isitifiketi / N-level / TVET', 'IDiploma', 'IDigri (Degree)'],
  xh: ['IBanga le-9 okanye ngaphantsi', 'IBanga le-10–11', 'IMatriki (iBanga le-12)', 'ISatifikethi / N-level / TVET', 'IDiploma', 'IDigri (Degree)'],
  st: ['Kereiti ya 9 kapa tlase', 'Kereiti ya 10–11', 'Matriki (Kereiti ya 12)', 'Setifikeiti / N-level / TVET', 'Diploma', 'Dikri (Degree)'],
};

const S = {
  en: {
    shareIntro: "💸 *Invite friends, pay less!* Forward the message below to friends, family or WhatsApp groups.\n• Friends who use your link pay *R{invited}* instead of R{full}.\n• When *{needed} friends* pay for their CV, {reward}.\n\nSo far: *{count} of {needed}* friends.",
    rewardPrice: "yours costs *R{invited}* too",
    rewardCredit: "you get *R{credit} off* your next payment",
    rewardDone: "you've already earned your reward 🎉",
    shareForward: "📄 *Need a CV?* I made mine on WhatsApp with CVuma. It's quick, and you can answer in English, isiZulu, isiXhosa or Sesotho.\nTap here to start and pay *R{invited}* instead of R{full}:\n👉 {link}",
    shareTip: "💸 Pay *R{invited}* instead of R{full}: reply *SHARE* and invite {needed} friends.",
    refProgress: "✅ *{friend}* finished their CV using your link! That's *{count} of {needed}* friends.",
    refUnlocked: "🎉 {needed} friends have paid with your link, so *your CV now costs R{invited}*! Reply *CV* to get it.",
    refCredit: "🎉 {needed} friends have paid with your link! You've earned *R{credit} off* your next payment (like your renewal after 30 days).",
    closed: "🚧 *CVuma* isn't open to the public yet. We're busy testing and will launch very soon. Thank you for your patience!",
    editMore: "✅ Saved. Anything else to change? Reply with a number:\n{list}\n\nReply *DONE* when you're finished, and I'll make your updated CV.",
    newPerson: "This looks like a CV for a *different person*. Your payment covers one person's CV. If you continue, this becomes a new CV and costs *R{price}*.\nReply *YES* to continue, or *CANCEL* to keep your CV as it is.",
    expired: "Your *30 days* of free changes have ended. To edit your CV, make a version for another job or write cover letters, pay *R{price}* for another 30 days.",
    paid30: "You can edit your CV, make versions for other jobs and write cover letters *free for the next 30 days*.",
    notClear: "Sorry, I didn't understand that. Please answer again in your own words:",
    tooLong: "That's quite long. Please send a shorter answer (a few sentences at most):",
    badLicence: "Please reply with your licence code (e.g. *Code 8*, *Code 10*, *Code 14*), *learner's* if you only have a learner's licence, or *NO*.",
    afterCv: "That's available once your CV is finished. Let's carry on:",
    helpIntro: "Here's what I can do. Tap *Options* below and choose one, or type the word in CAPITALS.",
    helpButton: "Options",
    letterAsk: "✉️ Let's write your *cover letter*. Which *job* and *company* is it for? (e.g. Cashier at Shoprite Tembisa)",
    letterAd: "Copy and paste the *job ad* (or its main requirements) so I can match your letter to it.\nReply *SKIP* if you don't have it.",
    letterWriting: "⏳ Writing your cover letter… this takes about 20 seconds.",
    letterReady: "✉️ Your cover letter for *{job}* is ready. The PDF is below. Here is the text too, if you need to paste it into an email:",
    letterAgain: "Reply *LETTER* any time to write one for another job.",
    letterTip: "✉️ Need a *cover letter* for a job? Reply *LETTER*.",
    letterPayFirst: "✉️ Cover letters are included once your CV is paid for.",
    subjects: "Which *subjects* did you take at school? Add your marks if you know them. (e.g. Maths 55%, English 68%, Accounting, Life Sciences)\nReply *SKIP* if you prefer not to say.",
    certificates: "Do you have any *certificates, licences or short courses*? (e.g. PSIRA Grade C, forklift licence, First Aid Level 1, food handling, SETA course, trade test)\nYour driver's licence comes later. Reply *SKIP* if none.",
    transport: "Do you have your *own transport* (a car or motorbike you can use to get to work)? Reply *YES* or *NO*.",
    shifts: "Are you willing to work *shifts, weekends and public holidays*? Reply *YES* or *NO*.",
    relocate: "Are you willing to *move to another town or city* for a job? Reply *YES* or *NO*.",
    editMenu: "✏️ What would you like to change? Reply with a number:\n{list}\n\nReply *CANCEL* to keep your CV as it is.",
    editCancelled: "No changes made. Your CV is still ready. Reply *CV* to get it.",
    editLater: "You can change your answers with *EDIT* once your CV is finished. Let's carry on:",
    editTip: "✏️ Need to fix something? Reply *EDIT*.",
    applyTips: "📌 *Tips for applying*\n• Most SA job ads ask for *certified copies* of your ID and highest qualification. Get them certified at a police station (free) and keep a few copies.\n• Read the ad carefully and follow its instructions (reference number, email subject, closing date).\n• Send your CV as the PDF, not a photo of it.\n• Keep your phone on and answer unknown numbers. Employers often call.\n• ⚠️ *Never pay* anyone to get a job. Real employers don't charge for interviews, training or uniforms.",
    jobAsk: 'Which *job* is this new CV for? (e.g. cleaner, security guard, packer)\nOr reply *ANY* for a *general CV* that suits any job.',
    jobTip: '💡 Applying for a *different kind of job*? Reply *JOB* any time and I\'ll make a version of your CV for that job. No need to answer everything again.',
    rewriting: '⏳ Rewriting your CV for this job…',
    welcome:
      "👋 Hi! I'm *CVuma*. I'll ask you a few short questions and turn your answers into a professional CV (PDF).\n\n" +
      'It takes about 5–10 minutes. Just type your answers in your own words.\n\n' +
      '🔒 Your details are only used to make your CV. They are deleted automatically after 6 months, or reply *DELETE* at any time to erase everything.\n\n' +
      'Reply *YES* to start.',
    langSet: "Great, we'll continue in English. 👍",
    notReady: 'No problem. Reply *YES* whenever you are ready to start.',
    name: 'Great! What is your *full name*? (e.g. Thandiwe Nkosi)',
    badName: 'Please send your full name, e.g. Thandiwe Nkosi.',
    phoneConfirm:
      "Should employers call you on *{phone}* (the number you're chatting from)?\n" +
      'Reply *YES*, or type the *correct number* if it is different.',
    phone: 'What *phone number* should employers call? (e.g. 072 123 4567)',
    badPhone: 'That number looks too short. Please try again, e.g. 072 123 4567.',
    email: "What is your *email address*? Reply *SKIP* if you don't have one.",
    badEmail: "That doesn't look like an email. Try again or reply *SKIP*.",
    nationality: 'What is your *nationality*? Reply with a number:\n1. South African\n2. Other',
    nationalityOther: 'Type your *nationality* (e.g. Zimbabwean, Mozambican).',
    idNumber:
      'What is your *South African ID number*? It has *13 digits* (e.g. 800101 5009 08 7).\n' +
      'It is only used on your CV. Reply *SKIP* if you prefer not to include it.',
    idOther: 'What is your *ID or passport number*? Reply *SKIP* if you prefer not to include it.',
    idLength: 'That has {n} digit(s). A South African ID number has exactly *13 digits*.',
    idDate: "The first 6 digits of an ID number are your date of birth (YYMMDD), and these don't form a real date.",
    idCheck: "That ID number doesn't pass the check-digit test, so one of the digits is probably mistyped.",
    idRetry: 'Please send your 13-digit ID number again, or reply *SKIP*.',
    location: 'Where do you *live*? Area and city is enough (e.g. Tembisa, Johannesburg).',
    target: 'What kind of *work are you looking for*? (e.g. cashier, general worker, admin clerk, driver)\n\nOr reply *ANY* for a *general CV* you can send for any kind of job.',
    eduLevel: 'What is your *highest education*? Reply with a number:',
    eduSchool:
      "Now your schools and colleges. We'll do *one at a time*, starting with the *most recent*. I'll ask about the others after this one.\n\n" +
      'Send the *name of the school or college*, *what you studied or the grade you passed*, and the *year you finished*.\n' +
      'If you are *still studying* there, say so instead of the year.\n' +
      '(e.g. Tshwane North TVET College, N4 Business Management, 2023)\n' +
      '(e.g. University of Johannesburg, BCom Accounting, still studying)',
    eduSchoolNext:
      'Send the *next school or college*: name, what you studied or the grade you passed, and the year you finished (or *still studying*).\n' +
      '(e.g. Thuto High School, Matric, 2020)',
    eduMore: 'Saved ✅ Did you attend *another school or college* you want on your CV? Reply *YES* or *NO*.',
    expAsk: 'Have you ever *worked*? Piece jobs, part-time, volunteering and helping in a family business all count. Reply *YES* or *NO*.',
    expRole:
      "We'll add your jobs *one at a time*, starting with your *most recent* job. I'll ask about your other jobs after this one.\n\n" +
      'What was the *job title*, or what did you do? (e.g. Cashier, Car wash attendant)',
    expRoleNext: 'Job {n}: What was the *job title* for this job? (e.g. Shelf packer)',
    expWhere: '*Where* did you work and *when*? (e.g. Shoprite Soweto, Jan 2023 – Aug 2024)',
    expWhen: 'When did you work there? Give the *months and years* (e.g. Oct 2026 – Dec 2026), or say *still working*. Reply *SKIP* if you really don\'t remember.',
    eduProgress: 'Good luck with your studies! 📚 *When do you expect to finish*, and do you have any *results so far*? (e.g. 2028, 8 distinctions, 86% average)\nReply *SKIP* if not.',
    expDuties: 'In your own words, what did you *do* in this job? Use your own words.',
    expMore: 'Saved job {n} ✅ Do you have *another job* to add? Reply *YES* or *NO*.',
    skills: 'What are you *good at*? List a few skills. (e.g. customer service, cash handling, cooking, Excel)',
    achievements:
      'Any *achievements* you are proud of? (e.g. Employee of the month, class rep, first aid certificate, sports captain)\n' +
      'Reply *SKIP* if none.',
    interests: 'Anything you do in your *free time* that shows the kind of person you are? (e.g. church choir, coaching kids\' soccer, volunteering, fixing phones, baking to sell)\nReply *SKIP* if none.',
    languages: 'Which *languages* do you speak? (e.g. English, isiZulu, Sesotho)',
    licence: "Do you have a *driver's licence*? Reply with the code (e.g. Code 10) or *NO*.",
    pdp: 'Do you also have a *PDP* (Professional Driving Permit)? Reply *YES* or *NO*.',
    availability: 'When can you *start* work? (e.g. Immediately, or 1 December)',
    references:
      'Give one or two *references*, one per line: *name*, *how they know you*, *phone number* and *email* (if they have one).\n' +
      '(e.g. Mr S. Dlamini, former supervisor, 082 555 1234, s.dlamini@gmail.com)\n' +
      'Reply *SKIP* if you have none.',
    pickNumber: 'Please reply with a number from 1 to {max}.',
    yesNo: 'Please reply *YES* or *NO*.',
    maxSchools: "That's {n} schools, which is plenty for one page 👍",
    maxJobs: "That's {n} jobs, which is plenty for one page 👍",
    welcomeBack: "Welcome back! 👋 Let's carry on.",
    deleted: '🗑️ All your details and your CV have been deleted. Send *HI* any time to start again.',
    help:
      'Commands:\n*RESTART* – start your CV again\n*DELETE* – erase all your data\n*CV* – get your CV link again\n*EDIT* – change an answer on your CV\n*LETTER* – write a cover letter for a job\n*SHARE* – invite friends and pay less\n*JOB* – make a version of your CV for a different job\n' +
      '*LANGUAGE* – change language\n*ABOUT* – who made CVuma\n*HELP* – this message',
    about:
      'ℹ️ *CVuma* was founded by *{founder}* to help South African job seekers get a professional CV quickly and affordably, straight from WhatsApp.',
    doneAgain: 'Your CV is ready, {name}.',
    ready: '✨ Your CV is ready, {name}!',
    footer: '_CVuma – founded by {founder}_',
    payHere:
      'To download your PDF CV, pay *R{price}* here:\n{link}\n\n' +
      'Pay with card, Instant EFT or SnapScan. Your CV will be sent here as soon as payment goes through.',
    hereCv: '📄 Here is your CV. Good luck with your applications! 💪',
    paid: '✅ Payment received! Here is your CV. Good luck! 💪',
    writing: '⏳ Writing your CV… this takes about 20 seconds.',
    heard: '🎙️ I heard: "{text}"',
    noVoice: "🎙️ I can't listen to voice notes yet. Please type your answer.",
    textOnly: 'Please reply with a text message.',
    error: 'Sorry, something went wrong on our side. Please send your last answer again.',
  },

  zu: {
    shareIntro: "💸 *Mema abangani, ukhokhe kancane!* Dlulisela umyalezo ongezansi kubangani, umndeni noma emaqenjini e-WhatsApp.\n• Abangani abasebenzisa isixhumanisi sakho bakhokha u-*R{invited}* esikhundleni sika-R{full}.\n• Uma abangani abangu-*{needed}* sebekhokhele ama-CV abo, {reward}.\n\nKuze kube manje: abangani abangu-*{count} kwabangu-{needed}*.",
    rewardPrice: "eyakho nayo izobiza u-*R{invited}*",
    rewardCredit: "uthola *u-R{credit} ophungulweni* enkokhelweni yakho elandelayo",
    rewardDone: "usuwutholile umklomelo wakho 🎉",
    shareForward: "📄 *Udinga i-CV?* Eyami ngiyenze ku-WhatsApp nge-CVuma. Kuyashesha, futhi ungaphendula ngesiNgisi, isiZulu, isiXhosa noma isiSuthu.\nThepha lapha ukuze uqale futhi ukhokhe u-*R{invited}* esikhundleni sika-R{full}:\n👉 {link}",
    shareTip: "💸 Khokha u-*R{invited}* esikhundleni sika-R{full}: phendula ngo-*SHARE* bese umema abangani abangu-{needed}.",
    refProgress: "✅ U-*{friend}* uqede i-CV yakhe esebenzisa isixhumanisi sakho! Lokho kungabangani abangu-*{count} kwabangu-{needed}*.",
    refUnlocked: "🎉 Abangani abangu-{needed} sebekhokhile ngesixhumanisi sakho, ngakho *i-CV yakho manje ibiza u-R{invited}*! Phendula ngo-*CV* ukuze uyithole.",
    refCredit: "🎉 Abangani abangu-{needed} sebekhokhile ngesixhumanisi sakho! Uthole *u-R{credit} ophungulweni* enkokhelweni yakho elandelayo (njengokuvuselela emva kwezinsuku ezingu-30).",
    closed: "🚧 I-*CVuma* ayikavulelwa umphakathi okwamanje. Sisahlola futhi sizovula maduze. Siyabonga ngokubekezela kwakho!",
    editMore: "✅ Kugciniwe. Kukhona okunye ofuna ukukushintsha? Phendula ngenombolo:\n{list}\n\nPhendula ngo-*DONE* uma usuqedile, ngizokwenzela i-CV yakho entsha.",
    newPerson: "Lokhu kubukeka njenge-CV *yomunye umuntu*. Inkokhelo yakho ingeye-CV yomuntu oyedwa. Uma uqhubeka, lokhu kuzoba yi-CV entsha futhi kubiza *R{price}*.\nPhendula ngo-*YEBO* ukuze uqhubeke, noma *CANCEL* ukuze i-CV yakho ihlale injalo.",
    expired: "Izinsuku zakho ezingu-*30* zezinguquko zamahhala seziphelile. Ukuze ushintshe i-CV yakho, wenze inguqulo yomunye umsebenzi noma ubhale izincwadi zesicelo, khokha u-*R{price}* ukuze uthole ezinye izinsuku ezingu-30.",
    paid30: "Ungashintsha i-CV yakho, wenze izinguqulo zeminye imisebenzi futhi ubhale izincwadi zesicelo *mahhala izinsuku ezingu-30 ezizayo*.",
    notClear: "Uxolo, angikuqondanga lokho. Sicela uphendule futhi ngamazwi akho:",
    tooLong: "Lokho kude kakhulu. Sicela uthumele impendulo emfushane (imisho embalwa nje):",
    badLicence: "Sicela uphendule ngekhodi yelayisensi yakho (isb. *Code 8*, *Code 10*, *Code 14*), *learner's* uma une-learner's kuphela, noma *CHA*.",
    afterCv: "Lokho kuyatholakala uma i-CV yakho isiqediwe. Masiqhubeke:",
    helpIntro: "Nakhu engingakwenza. Thepha *Okukhethwayo* ngezansi ukhethe okukodwa, noma ubhale igama ngamaletha amakhulu.",
    helpButton: "Okukhethwayo",
    letterAsk: "✉️ Masibhale *incwadi yakho yesicelo (cover letter)*. Ingeyamuphi *umsebenzi* futhi ingeyayiphi *inkampani*? (isb. Cashier eShoprite Tembisa)",
    letterAd: "Kopisha bese unamathisela *isikhangiso somsebenzi* (noma okudingwayo okuyinhloko) ukuze incwadi yakho ihambisane naso.\nPhendula ngo-*DLULA* uma ungenaso.",
    letterWriting: "⏳ Ngibhala incwadi yakho… lokhu kuthatha cishe imizuzwana engu-20.",
    letterReady: "✉️ Incwadi yakho yomsebenzi we-*{job}* isilungile (ngesiNgisi). I-PDF ingezansi. Nawu nombhalo, uma udinga ukuwunamathisela ku-email:",
    letterAgain: "Phendula ngo-*LETTER* noma nini ukuze ngibhale eyomunye umsebenzi.",
    letterTip: "✉️ Udinga *incwadi yesicelo (cover letter)*? Phendula ngo-*LETTER*.",
    letterPayFirst: "✉️ Izincwadi zesicelo zifakiwe uma i-CV yakho isikhokhelwe.",
    subjects: "Yiziphi *izifundo* owazenza esikoleni? Faka namamaki akho uma uwazi. (isb. Maths 55%, English 68%, Accounting, Life Sciences)\nPhendula ngo-*DLULA* uma ungafuni ukusho.",
    certificates: "Ingabe unazo *izitifiketi, amalayisensi noma izifundo ezimfushane*? (isb. PSIRA Grade C, ilayisensi ye-forklift, First Aid Level 1, ukuphatha ukudla, isifundo se-SETA, i-trade test)\nIlayisensi yokushayela izobuzwa kamuva. Phendula ngo-*DLULA* uma ungenazo.",
    transport: "Ingabe *unayo eyakho into yokuhamba* (imoto noma isithuthuthu ongasisebenzisa ukuya emsebenzini)? Phendula ngo-*YEBO* noma *CHA*.",
    shifts: "Ingabe uzimisele ukusebenza *ama-shift, ngezimpelasonto nangamaholide omphakathi*? Phendula ngo-*YEBO* noma *CHA*.",
    relocate: "Ingabe uzimisele *ukuthuthela kwelinye idolobha* ngenxa yomsebenzi? Phendula ngo-*YEBO* noma *CHA*.",
    editMenu: "✏️ Yini ofuna ukuyishintsha? Phendula ngenombolo:\n{list}\n\nPhendula ngo-*CANCEL* ukuze i-CV yakho ihlale injalo.",
    editCancelled: "Akukho okushintshiwe. I-CV yakho isalungile. Phendula ngo-*CV* ukuze uyithole.",
    editLater: "Ungashintsha izimpendulo zakho ngo-*EDIT* uma i-CV yakho isiqediwe. Masiqhubeke:",
    editTip: "✏️ Kukhona ofuna ukukulungisa? Phendula ngo-*EDIT*.",
    applyTips: "📌 *Amathiphu okufaka izicelo*\n• Izikhangiso eziningi zemisebenzi zicela *amakhophi aqinisekisiwe (certified)* kamazisi wakho neziqu zakho eziphezulu. Wenze aqinisekiswe esiteshini samaphoyisa (mahhala) ugcine amakhophi ambalwa.\n• Funda isikhangiso kahle wenze lokho esikushoyo (inombolo yereferensi, isihloko se-email, usuku lokuvala).\n• Thumela i-CV yakho njenge-PDF, hhayi isithombe sayo.\n• Gcina ifoni yakho ivuliwe uphendule izinombolo ongazazi. Abaqashi bavame ukushaya.\n• ⚠️ *Ungalokothi ukhokhe* muntu ukuze uthole umsebenzi. Abaqashi bangempela abakhokhisi izinhlolokhono, ukuqeqeshwa noma imifaniswano.",
    jobAsk: 'Le CV entsha ingeyamuphi *umsebenzi*? (isb. umhlanzi, unogada, umpakishi)\nNoma uphendule ngo-*NOMA YINI* uma ufuna *i-CV ejwayelekile* efanela noma yimuphi umsebenzi.',
    jobTip: '💡 Ufaka isicelo *somsebenzi ohlukile*? Phendula ngo-*JOB* noma nini, ngizokwenzela i-CV efanele lowo msebenzi. Awudingi ukuphendula yonke imibuzo futhi.',
    rewriting: '⏳ Ngibhala kabusha i-CV yakho yalo msebenzi…',
    welcome:
      '👋 Sawubona! NginguCVuma. Ngizokubuza imibuzo emifushane bese ngiguqula izimpendulo zakho zibe yi-CV esezingeni (PDF).\n\n' +
      'Kuthatha cishe imizuzu emi-5 kuya kwe-10. Vele ubhale izimpendulo zakho ngamazwi akho.\n\n' +
      '🔒 Imininingwane yakho isetshenziselwa ukwenza i-CV yakho kuphela. Isuswa ngokuzenzakalelayo emva kwezinyanga eziyi-6, noma phendula ngo-*DELETE* noma nini ukuze kususwe konke.\n\n' +
      '📄 I-CV yakho izobhalwa ngesiNgisi, ngoba abaqashi bayidinga kanjalo.\n\n' +
      'Phendula ngo-*YEBO* ukuze siqale.',
    langSet: 'Kulungile, sizoqhubeka ngesiZulu. 👍',
    notReady: 'Kulungile. Phendula ngo-*YEBO* noma nini lapho usukulungele ukuqala.',
    name: 'Kuhle! Ngubani *igama lakho eliphelele*? (isb. Thandiwe Nkosi)',
    badName: 'Sicela uthumele igama lakho eliphelele, isb. Thandiwe Nkosi.',
    phoneConfirm:
      'Ingabe abaqashi bangakushayela ku-*{phone}* (inombolo oxoxa ngayo manje)?\n' +
      'Phendula ngo-*YEBO*, noma ubhale *inombolo efanele* uma ihlukile.',
    phone: 'Iyiphi *inombolo yocingo* abaqashi okufanele bakushayele kuyo? (isb. 072 123 4567)',
    badPhone: 'Leyo nombolo ibukeka imfushane kakhulu. Sicela uzame futhi, isb. 072 123 4567.',
    email: 'Liyini *ikheli lakho le-email*? Phendula ngo-*DLULA* uma ungenalo.',
    badEmail: 'Lokho akubukeki njenge-email. Zama futhi noma uphendule ngo-*DLULA*.',
    nationality: 'Buyini *ubuzwe bakho*? Phendula ngenombolo:\n1. NgingowaseNingizimu Afrika\n2. Okunye',
    nationalityOther: 'Bhala *ubuzwe bakho* (isb. Zimbabwean, Mozambican).',
    idNumber:
      'Iyiphi *inombolo kamazisi wakho waseNingizimu Afrika*? Inamadijithi angu-*13* (isb. 800101 5009 08 7).\n' +
      'Isetshenziswa ku-CV yakho kuphela. Phendula ngo-*DLULA* uma ungafuni ukuyifaka.',
    idOther: 'Iyiphi *inombolo kamazisi noma yepasipoti*? Phendula ngo-*DLULA* uma ungafuni ukuyifaka.',
    idLength: 'Lokho kunamadijithi angu-{n}. Inombolo kamazisi waseNingizimu Afrika inamadijithi angu-*13* ncamashi.',
    idDate: 'Amadijithi ayi-6 okuqala enombolo kamazisi ayilanga lakho lokuzalwa (YYMMDD), futhi lawa awakhi usuku lwangempela.',
    idCheck: 'Leyo nombolo kamazisi ayiphumeleli ekuhlolweni kwedijithi yokugcina, ngakho kungenzeka ukuthi enye yamadijithi ibhalwe kabi.',
    idRetry: 'Sicela uthumele futhi inombolo kamazisi enamadijithi angu-13, noma uphendule ngo-*DLULA*.',
    location: '*Uhlala kuphi*? Indawo nedolobha kwanele (isb. Tembisa, Johannesburg).',
    target: 'Ufuna *umsebenzi onjani*? (isb. ukhashiye, isisebenzi esijwayelekile, umabhalane, umshayeli)\n\nNoma uphendule ngo-*NOMA YINI* uma ufuna *i-CV ejwayelekile* ongayithumela kunoma yimuphi umsebenzi.',
    eduLevel: 'Iyiphi *imfundo yakho ephezulu kakhulu*? Phendula ngenombolo:',
    eduSchool:
      'Manje izikole namakolishi akho. Sizokwenza *okukodwa ngesikhathi*, siqale *ngokwakamuva*. Ngizobuza ngokunye ngemuva kwalokhu.\n\n' +
      'Thumela *igama lesikole noma lekolishi*, *lokho okufundile noma ibanga olipasile*, kanye *nonyaka oqede ngawo*.\n' +
      'Uma *usafunda* khona, bhala lokho esikhundleni sonyaka.\n' +
      '(isb. Tshwane North TVET College, N4 Business Management, 2023)\n' +
      '(isb. University of Johannesburg, BCom Accounting, ngisafunda)',
    eduSchoolNext:
      'Thumela *isikole noma ikolishi elilandelayo*: igama, lokho okufundile noma ibanga olipasile, nonyaka oqede ngawo (noma *ngisafunda*).\n' +
      '(isb. Thuto High School, Matric, 2020)',
    eduMore: 'Kugciniwe ✅ Ingabe kukhona *esinye isikole noma ikolishi* ofuna kube ku-CV yakho? Phendula ngo-*YEBO* noma *CHA*.',
    expAsk:
      'Wake *wasebenza*? Ama-piece job, umsebenzi wesikhashana, ukuvolontiya nokusiza ebhizinisini lomndeni konke kuyabalwa. Phendula ngo-*YEBO* noma *CHA*.',
    expRole:
      'Sizofaka imisebenzi yakho *owodwa ngesikhathi*, siqale ngomsebenzi wakho *wakamuva*. Ngizobuza ngeminye ngemuva kwalona.\n\n' +
      'Wawubizwa ngokuthini *lowo msebenzi*, noma yini owawuyenza? (isb. Cashier, umgezi wezimoto)',
    expRoleNext: 'Umsebenzi {n}: Wawubizwa ngokuthini *lo msebenzi*? (isb. Shelf packer)',
    expWhere: 'Wawusebenza *kuphi* futhi *nini*? (isb. Shoprite Soweto, Jan 2023 – Aug 2024)',
    expWhen: 'Wawusebenza nini lapho? Bhala *izinyanga neminyaka* (isb. Oct 2026 – Dec 2026), noma uthi *ngisasebenza*. Phendula *SKIP* uma ungakhumbuli.',
    eduProgress: 'Sikufisela inhlanhla ezifundweni! 📚 *Ulindele ukuqeda nini*, futhi unayo yini *imiphumela* okwamanje? (isb. 2028, ama-distinction angu-8, isilinganiso esingu-86%)\nPhendula *SKIP* uma ungenayo.',
    expDuties: 'Ngamazwi akho, yini owawuyenza kulo msebenzi?',
    expMore: 'Umsebenzi {n} ugciniwe ✅ Ingabe *unomunye umsebenzi* ongawufaka? Phendula ngo-*YEBO* noma *CHA*.',
    skills: 'Yini *oyenza kahle*? Bhala amakhono ambalwa. (isb. ukusiza amakhasimende, ukuphatha imali, ukupheka, i-Excel)',
    achievements:
      'Ingabe kukhona *okuzuzile* oziqhenya ngakho? (isb. Isisebenzi senyanga, umholi wekilasi, isitifiketi sosizo lokuqala, ukaputeni wezemidlalo)\n' +
      'Phendula ngo-*DLULA* uma kungekho.',
    interests: 'Kukhona yini okwenzayo *ngesikhathi sakho sokuphumula* okukhombisa ukuthi ungumuntu onjani? (isb. ikwaya yasesontweni, ukuqeqesha izingane ibhola, ukuvolontiya, ukulungisa amafoni, ukubhaka ukuze uthengise)\nPhendula ngo-*DLULA* uma kungekho.',
    languages: 'Yiziphi *izilimi* ozikhulumayo? (isb. isiZulu, isiNgisi, Sesotho)',
    licence: 'Ingabe une-*layisensi yokushayela*? Phendula ngekhodi (isb. Code 10) noma *CHA*.',
    pdp: 'Ingabe une-*PDP* (Professional Driving Permit) futhi? Phendula ngo-*YEBO* noma *CHA*.',
    availability: 'Ungaqala *nini* ukusebenza? (isb. Manje, noma 1 December)',
    references:
      'Nikeza abantu abangakufakazela (*references*), oyedwa noma ababili, ngamunye emgqeni wakhe: *igama*, *bakwazi kanjani*, *inombolo yocingo* ne-*email* (uma benayo).\n' +
      '(isb. Mr S. Dlamini, owayengumphathi wami, 082 555 1234, s.dlamini@gmail.com)\n' +
      'Phendula ngo-*DLULA* uma ungenabo.',
    pickNumber: 'Sicela uphendule ngenombolo esuka ku-1 kuya ku-{max}.',
    yesNo: 'Sicela uphendule ngo-*YEBO* noma *CHA*.',
    maxSchools: 'Lezo yizikole ezingu-{n}, ezanele ekhasini elilodwa 👍',
    maxJobs: 'Leyo yimisebenzi engu-{n}, eyanele ekhasini elilodwa 👍',
    welcomeBack: 'Siyakwamukela futhi! 👋 Masiqhubeke.',
    deleted: '🗑️ Yonke imininingwane yakho ne-CV yakho kususiwe. Thumela u-*HI* noma nini ukuze uqale futhi.',
    help:
      'Imiyalo:\n*RESTART* – qala i-CV yakho kabusha\n*DELETE* – susa yonke imininingwane yakho\n*CV* – thola isixhumanisi se-CV yakho futhi\n*EDIT* – shintsha impendulo ku-CV yakho\n*LETTER* – bhala incwadi yesicelo yomsebenzi\n*SHARE* – mema abangani ukhokhe kancane\n*JOB* – yenza i-CV yomunye umsebenzi\n' +
      '*LANGUAGE* – shintsha ulimi\n*ABOUT* – ubani owenza i-CVuma\n*HELP* – lo myalezo',
    about:
      'ℹ️ I-*CVuma* yasungulwa ngu-*{founder}* ukusiza abafuna umsebenzi eNingizimu Afrika bathole i-CV esezingeni ngokushesha nangentengo ephansi, ngqo ku-WhatsApp.',
    doneAgain: 'I-CV yakho isilungile, {name}.',
    ready: '✨ I-CV yakho isilungile, {name}! Nasi isifinyezo sayo (ngesiNgisi):',
    footer: '_CVuma – yasungulwa ngu-{founder}_',
    payHere:
      'Ukuze udawunilode i-CV yakho ye-PDF, khokha u-*R{price}* lapha:\n{link}\n\n' +
      'Khokha ngekhadi, nge-Instant EFT noma nge-SnapScan. I-CV yakho izothunyelwa lapha ngokushesha uma inkokhelo isiphumelele.',
    hereCv: '📄 Nansi i-CV yakho. Inhlanhla ezicelweni zakho! 💪',
    paid: '✅ Inkokhelo itholakele! Nansi i-CV yakho. Inhlanhla! 💪',
    writing: '⏳ Ngibhala i-CV yakho… lokhu kuthatha cishe imizuzwana engu-20.',
    heard: '🎙️ Ngizwe: "{text}"',
    noVoice: '🎙️ Angikwazi ukulalela ama-voice note okwamanje. Sicela ubhale impendulo yakho.',
    textOnly: 'Sicela uphendule ngomyalezo obhaliwe.',
    error: 'Uxolo, kukhona okungahambanga kahle ngasohlangothini lwethu. Sicela uthumele futhi impendulo yakho yokugcina.',
  },

  xh: {
    shareIntro: "💸 *Mema abahlobo, uhlawule kancinci!* Dlulisela lo myalezo ungezantsi kubahlobo, usapho okanye kumaqela e-WhatsApp.\n• Abahlobo abasebenzisa ikhonkco lakho bahlawula *R{invited}* endaweni ye-R{full}.\n• Xa abahlobo aba-*{needed}* sele behlawulele ii-CV zabo, {reward}.\n\nUkuza kuthi ga ngoku: abahlobo aba-*{count} kwaba-{needed}*.",
    rewardPrice: "eyakho nayo iza kuxabisa *R{invited}*",
    rewardCredit: "ufumana *isaphulelo se-R{credit}* kwintlawulo yakho elandelayo",
    rewardDone: "sele uyifumene imbasa yakho 🎉",
    shareForward: "📄 *Ufuna i-CV?* Eyam ndiyenze kwi-WhatsApp nge-CVuma. Iyakhawuleza, kwaye ungaphendula ngesiNgesi, isiZulu, isiXhosa okanye isiSuthu.\nCofa apha ukuze uqale kwaye uhlawule *R{invited}* endaweni ye-R{full}:\n👉 {link}",
    shareTip: "💸 Hlawula *R{invited}* endaweni ye-R{full}: phendula ngo-*SHARE* uze umeme abahlobo aba-{needed}.",
    refProgress: "✅ U-*{friend}* ugqibe i-CV yakhe esebenzisa ikhonkco lakho! Ngabahlobo aba-*{count} kwaba-{needed}* abo.",
    refUnlocked: "🎉 Abahlobo aba-{needed} sele behlawule ngekhonkco lakho, ngoko *i-CV yakho ngoku ixabisa iR{invited}*! Phendula ngo-*CV* ukuze uyifumane.",
    refCredit: "🎉 Abahlobo aba-{needed} sele behlawule ngekhonkco lakho! Ufumene *isaphulelo se-R{credit}* kwintlawulo yakho elandelayo (njengohlaziyo emva kweentsuku ezingama-30).",
    closed: "🚧 I-*CVuma* ayikavulelwa uluntu okwangoku. Sisavavanya kwaye siza kuvula kungekudala. Enkosi ngomonde wakho!",
    editMore: "✅ Kugciniwe. Ikhona enye into ofuna ukuyitshintsha? Phendula ngenombolo:\n{list}\n\nPhendula ngo-*DONE* xa ugqibile, ndiza kukwenzela i-CV yakho entsha.",
    newPerson: "Oku kubonakala njenge-CV *yomnye umntu*. Intlawulo yakho yeyeCV yomntu omnye. Ukuba uyaqhubeka, oku kuza kuba yi-CV entsha kwaye kubiza *R{price}*.\nPhendula ngo-*EWE* ukuze uqhubeke, okanye *CANCEL* ukuze i-CV yakho ihlale injalo.",
    expired: "Iintsuku zakho ezingama-*30* zotshintsho lwasimahla ziphelile. Ukuze utshintshe i-CV yakho, wenze inguqulelo yomnye umsebenzi okanye ubhale iileta zesicelo, hlawula *R{price}* ukuze ufumane ezinye iintsuku ezingama-30.",
    paid30: "Ungatshintsha i-CV yakho, wenze iinguqulelo zeminye imisebenzi kwaye ubhale iileta zesicelo *simahla kwiintsuku ezingama-30 ezizayo*.",
    notClear: "Uxolo, andikuqondanga oko. Nceda uphendule kwakhona ngamazwi akho:",
    tooLong: "Oko kude kakhulu. Nceda uthumele impendulo emfutshane (izivakalisi ezimbalwa nje):",
    badLicence: "Nceda uphendule ngekhowudi yelayisensi yakho (umz. *Code 8*, *Code 10*, *Code 14*), *learner's* ukuba une-learner's kuphela, okanye *HAYI*.",
    afterCv: "Oko kuyafumaneka xa i-CV yakho igqityiwe. Masiqhubeke:",
    helpIntro: "Nantsi into endinokuyenza. Cofa *Iinketho* ngezantsi ukhethe enye, okanye ubhale igama ngoonobumba abakhulu.",
    helpButton: "Iinketho",
    letterAsk: "✉️ Masibhale *ileta yakho yesicelo (cover letter)*. Yeyowuphi *umsebenzi* kwaye yeyeyiphi *inkampani*? (umz. Cashier eShoprite Khayelitsha)",
    letterAd: "Kopa uze uncamathisele *intengiso yomsebenzi* (okanye izinto eziphambili ezifunekayo) ukuze ileta yakho ihambelane nayo.\nPhendula ngo-*TSIBA* ukuba awunayo.",
    letterWriting: "⏳ Ndibhala ileta yakho… oku kuthatha malunga nemizuzwana engama-20.",
    letterReady: "✉️ Ileta yakho yomsebenzi we-*{job}* ilungile (ngesiNgesi). I-PDF ingezantsi. Nanku nombhalo, ukuba ufuna ukuwuncamathisela kwi-imeyile:",
    letterAgain: "Phendula ngo-*LETTER* nanini na ukuze ndibhale eyomnye umsebenzi.",
    letterTip: "✉️ Ufuna *ileta yesicelo (cover letter)*? Phendula ngo-*LETTER*.",
    letterPayFirst: "✉️ Iileta zesicelo ziqukiwe xa i-CV yakho sele ihlawulelwe.",
    subjects: "Zeziphi *izifundo* owazenzayo esikolweni? Faka namanqaku akho ukuba uyawazi. (umz. Maths 55%, English 68%, Accounting, Life Sciences)\nPhendula ngo-*TSIBA* ukuba awufuni ukuxela.",
    certificates: "Ingaba unazo *izatifikethi, iilayisensi okanye izifundo ezimfutshane*? (umz. PSIRA Grade C, ilayisensi ye-forklift, First Aid Level 1, ukuphatha ukutya, isifundo se-SETA, i-trade test)\nIlayisensi yokuqhuba iza kubuzwa kamva. Phendula ngo-*TSIBA* ukuba awunazo.",
    transport: "Ingaba *unazo ezakho izithuthi* (imoto okanye isithuthuthu onokusisebenzisa ukuya emsebenzini)? Phendula ngo-*EWE* okanye *HAYI*.",
    shifts: "Ingaba uzimisele ukusebenza *ii-shift, ngeempela-veki nangeeholide zikawonke-wonke*? Phendula ngo-*EWE* okanye *HAYI*.",
    relocate: "Ingaba uzimisele *ukufudukela kwenye idolophu okanye isixeko* ngenxa yomsebenzi? Phendula ngo-*EWE* okanye *HAYI*.",
    editMenu: "✏️ Yintoni ofuna ukuyitshintsha? Phendula ngenombolo:\n{list}\n\nPhendula ngo-*CANCEL* ukuze i-CV yakho ihlale injalo.",
    editCancelled: "Akukho nto itshintshiweyo. I-CV yakho isalungile. Phendula ngo-*CV* ukuze uyifumane.",
    editLater: "Ungatshintsha iimpendulo zakho ngo-*EDIT* xa i-CV yakho igqityiwe. Masiqhubeke:",
    editTip: "✏️ Ikhona into ofuna ukuyilungisa? Phendula ngo-*EDIT*.",
    applyTips: "📌 *Iingcebiso zokufaka izicelo*\n• Uninzi lweentengiso zemisebenzi lucela *iikopi eziqinisekisiweyo (certified)* zesazisi sakho nesatifikethi semfundo yakho ephezulu. Ziqinisekise kwisikhululo samapolisa (simahla) ugcine iikopi ezimbalwa.\n• Funda intengiso kakuhle wenze oko ikuthethayo (inombolo yesalathiso, isihloko se-imeyile, umhla wokuvala).\n• Thumela i-CV yakho njenge-PDF, hayi umfanekiso wayo.\n• Gcina ifowuni yakho ivuliwe uphendule iinombolo ongazaziyo. Abaqeshi badla ngokutsalela umnxeba.\n• ⚠️ *Ungaze uhlawule* mntu ukuze ufumane umsebenzi. Abaqeshi bokwenyani abahlawulisi udliwano-ndlebe, uqeqesho okanye iyunifomu.",
    jobAsk: 'Le CV intsha yeyowuphi *umsebenzi*? (umz. umcoci, unogada, umpakishi)\nOkanye uphendule ngo-*NANTONI NA* ukuba ufuna *i-CV eqhelekileyo* elungele nawuphi na umsebenzi.',
    jobTip: '💡 Ufaka isicelo *somsebenzi owahlukileyo*? Phendula ngo-*JOB* nanini na, ndiza kukwenzela i-CV elungele loo msebenzi. Akunyanzelekanga ukuba uphendule yonke imibuzo kwakhona.',
    rewriting: '⏳ Ndibhala kwakhona i-CV yakho yalo msebenzi…',
    welcome:
      '👋 Molo! NdinguCVuma. Ndiza kukubuza imibuzo emifutshane ndize ndiguqule iimpendulo zakho zibe yi-CV esemgangathweni (PDF).\n\n' +
      'Kuthatha malunga nemizuzu emi-5 ukuya kwe-10. Bhala nje iimpendulo zakho ngamazwi akho.\n\n' +
      '🔒 Iinkcukacha zakho zisetyenziselwa ukwenza i-CV yakho kuphela. Zicinywa ngokuzenzekelayo emva kweenyanga ezi-6, okanye uphendule ngo-*DELETE* nangaliphi na ixesha ukuze kucinywe yonke into.\n\n' +
      '📄 I-CV yakho iza kubhalwa ngesiNgesi, kuba abaqeshi bayifuna njalo.\n\n' +
      'Phendula ngo-*EWE* ukuze siqale.',
    langSet: 'Kulungile, siza kuqhubeka ngesiXhosa. 👍',
    notReady: 'Akukho ngxaki. Phendula ngo-*EWE* nanini na xa ukulungele ukuqala.',
    name: 'Kulungile! Ngubani *igama lakho elipheleleyo*? (umz. Thandiwe Nkosi)',
    badName: 'Nceda uthumele igama lakho elipheleleyo, umz. Thandiwe Nkosi.',
    phoneConfirm:
      'Ingaba abaqeshi banokukutsalela umnxeba ku-*{phone}* (inombolo oncokola ngayo ngoku)?\n' +
      'Phendula ngo-*EWE*, okanye ubhale *inombolo echanekileyo* ukuba yahlukile.',
    phone: 'Yeyiphi *inombolo yomnxeba* abaqeshi abafanele bakutsalele kuyo? (umz. 072 123 4567)',
    badPhone: 'Loo nombolo ibonakala imfutshane kakhulu. Nceda uzame kwakhona, umz. 072 123 4567.',
    email: 'Yintoni *idilesi yakho ye-imeyile*? Phendula ngo-*TSIBA* ukuba awunayo.',
    badEmail: 'Oko akubonakali njenge-imeyile. Zama kwakhona okanye uphendule ngo-*TSIBA*.',
    nationality: 'Bobuphi *ubuzwe bakho*? Phendula ngenombolo:\n1. NdingowaseMzantsi Afrika\n2. Obunye',
    nationalityOther: 'Bhala *ubuzwe bakho* (umz. Zimbabwean, Mozambican).',
    idNumber:
      'Yeyiphi *inombolo yesazisi sakho saseMzantsi Afrika*? Inamanani ali-*13* (umz. 800101 5009 08 7).\n' +
      'Isetyenziswa kwi-CV yakho kuphela. Phendula ngo-*TSIBA* ukuba awufuni ukuyifaka.',
    idOther: 'Yeyiphi *inombolo yesazisi okanye yepaspoti*? Phendula ngo-*TSIBA* ukuba awufuni ukuyifaka.',
    idLength: 'Oko kunamanani ali-{n}. Inombolo yesazisi saseMzantsi Afrika inamanani ali-*13* kanye.',
    idDate: 'Amanani ama-6 okuqala enombolo yesazisi ngumhla wakho wokuzalwa (YYMMDD), kwaye la awenzi umhla wokwenyani.',
    idCheck: 'Loo nombolo yesazisi ayiphumeleli kuvavanyo lwenani lokugqibela, ngoko elinye lamanani mhlawumbi libhalwe gwenxa.',
    idRetry: 'Nceda uthumele kwakhona inombolo yesazisi enamanani ali-13, okanye uphendule ngo-*TSIBA*.',
    location: '*Uhlala phi*? Indawo nesixeko kwanele (umz. Khayelitsha, Cape Town).',
    target: 'Ufuna *msebenzi muni*? (umz. ikhashiyala, umsebenzi jikelele, unobhala, umqhubi)\n\nOkanye uphendule ngo-*NANTONI NA* ukuba ufuna *i-CV eqhelekileyo* onokuyithumela kuwo nawuphi na umsebenzi.',
    eduLevel: 'Yeyiphi *imfundo yakho ephezulu*? Phendula ngenombolo:',
    eduSchool:
      'Ngoku izikolo neekholeji zakho. Siza kwenza *enye ngexesha*, siqale *ngeyokugqibela*. Ndiza kubuza ngezinye emva kwale.\n\n' +
      'Thumela *igama lesikolo okanye lekholeji*, *into oyifundileyo okanye ibanga olipasileyo*, kunye *nonyaka ogqibe ngawo*.\n' +
      'Ukuba *usafunda* apho, bhala oko endaweni yonyaka.\n' +
      '(umz. Tshwane North TVET College, N4 Business Management, 2023)\n' +
      '(umz. University of Johannesburg, BCom Accounting, ndisafunda)',
    eduSchoolNext:
      'Thumela *isikolo okanye ikholeji elandelayo*: igama, into oyifundileyo okanye ibanga olipasileyo, nonyaka ogqibe ngawo (okanye *ndisafunda*).\n' +
      '(umz. Thuto High School, Matric, 2020)',
    eduMore: 'Kugciniwe ✅ Ingaba ukhona *esinye isikolo okanye ikholeji* ofuna ibe kwi-CV yakho? Phendula ngo-*EWE* okanye *HAYI*.',
    expAsk:
      'Wakhe *wasebenza*? Ii-piece job, umsebenzi wexesha elithile, ukuvolontiya nokunceda kwishishini losapho konke kuyabalwa. Phendula ngo-*EWE* okanye *HAYI*.',
    expRole:
      'Siza kongeza imisebenzi yakho *omnye ngexesha*, siqale ngomsebenzi wakho *wokugqibela*. Ndiza kubuza ngeminye emva kwalo.\n\n' +
      'Wawubizwa ngokuba yintoni *loo msebenzi*, okanye wawusenza ntoni? (umz. Cashier, umhlambi weemoto)',
    expRoleNext: 'Umsebenzi {n}: Wawubizwa ngokuba yintoni *lo msebenzi*? (umz. Shelf packer)',
    expWhere: 'Wawusebenza *phi* kwaye *nini*? (umz. Shoprite Soweto, Jan 2023 – Aug 2024)',
    expWhen: 'Wawusebenza nini apho? Bhala *iinyanga neminyaka* (umz. Oct 2026 – Dec 2026), okanye uthi *ndisasebenza*. Phendula *SKIP* ukuba awukhumbuli.',
    eduProgress: 'Sikunqwenelela impumelelo kwizifundo! 📚 *Ulindele ukugqiba nini*, kwaye unazo na *iziphumo* okwangoku? (umz. 2028, ii-distinction ezi-8, umyinge we-86%)\nPhendula *SKIP* ukuba akunjalo.',
    expDuties: 'Ngamazwi akho, wawusenza ntoni kulo msebenzi?',
    expMore: 'Umsebenzi {n} ugciniwe ✅ Ingaba *unomnye umsebenzi* ongawongeza? Phendula ngo-*EWE* okanye *HAYI*.',
    skills: 'Yintoni *oyenza kakuhle*? Bhala izakhono ezimbalwa. (umz. inkonzo kubathengi, ukuphatha imali, ukupheka, i-Excel)',
    achievements:
      'Ingaba zikhona *iimpumelelo* ozingca ngazo? (umz. Umsebenzi wenyanga, inkokheli yeklasi, isatifikethi soncedo lokuqala, ukapteni wezemidlalo)\n' +
      'Phendula ngo-*TSIBA* ukuba azikho.',
    interests: 'Ingaba ikhona into oyenzayo *ngexesha lakho lokuphumla* ebonisa ukuba ungumntu onjani? (umz. ikwayala yasecaweni, ukuqeqesha abantwana ibhola, ukuvolontiya, ukulungisa iifowuni, ukubhaka ukuze uthengise)\nPhendula ngo-*TSIBA* ukuba ayikho.',
    languages: 'Zeziphi *iilwimi* ozithethayo? (umz. isiXhosa, isiNgesi, Afrikaans)',
    licence: 'Ingaba une-*layisensi yokuqhuba*? Phendula ngekhowudi (umz. Code 10) okanye *HAYI*.',
    pdp: 'Ingaba une-*PDP* (Professional Driving Permit) kwakhona? Phendula ngo-*EWE* okanye *HAYI*.',
    availability: 'Unokuqala *nini* ukusebenza? (umz. Ngoku, okanye 1 December)',
    references:
      'Nika abantu abanokukungqinela (*references*), omnye okanye ababini, ngamnye kumgca wakhe: *igama*, *bakwazi njani*, *inombolo yomnxeba* ne-*imeyile* (ukuba banayo).\n' +
      '(umz. Mr S. Dlamini, owayengumphathi wam, 082 555 1234, s.dlamini@gmail.com)\n' +
      'Phendula ngo-*TSIBA* ukuba abekho.',
    pickNumber: 'Nceda uphendule ngenombolo ukusuka ku-1 ukuya ku-{max}.',
    yesNo: 'Nceda uphendule ngo-*EWE* okanye *HAYI*.',
    maxSchools: 'Zizikolo ezi-{n} ezo, ezaneleyo kwiphepha elinye 👍',
    maxJobs: 'Yimisebenzi emi-{n} leyo, eyaneleyo kwiphepha elinye 👍',
    welcomeBack: 'Wamkelekile kwakhona! 👋 Masiqhubeke.',
    deleted: '🗑️ Zonke iinkcukacha zakho ne-CV yakho zicinyiwe. Thumela u-*HI* nanini na ukuze uqale kwakhona.',
    help:
      'Imiyalelo:\n*RESTART* – qala i-CV yakho kwakhona\n*DELETE* – cima zonke iinkcukacha zakho\n*CV* – fumana ikhonkco le-CV yakho kwakhona\n*EDIT* – tshintsha impendulo kwi-CV yakho\n*LETTER* – bhala ileta yesicelo yomsebenzi\n*SHARE* – mema abahlobo uhlawule kancinci\n*JOB* – yenza i-CV yomnye umsebenzi\n' +
      '*LANGUAGE* – tshintsha ulwimi\n*ABOUT* – ngubani owenza i-CVuma\n*HELP* – lo myalezo',
    about:
      'ℹ️ I-*CVuma* yasekwa ngu-*{founder}* ukunceda abafuna imisebenzi eMzantsi Afrika bafumane i-CV esemgangathweni ngokukhawuleza nangexabiso eliphantsi, ngqo kwi-WhatsApp.',
    doneAgain: 'I-CV yakho ilungile, {name}.',
    ready: '✨ I-CV yakho ilungile, {name}! Nasi isishwankathelo sayo (ngesiNgesi):',
    footer: '_CVuma – yasekwa ngu-{founder}_',
    payHere:
      'Ukuze ukhuphele i-CV yakho ye-PDF, hlawula *R{price}* apha:\n{link}\n\n' +
      'Hlawula ngekhadi, nge-Instant EFT okanye nge-SnapScan. I-CV yakho iza kuthunyelwa apha nje ukuba intlawulo iphumelele.',
    hereCv: '📄 Nantsi i-CV yakho. Ithamsanqa kwizicelo zakho! 💪',
    paid: '✅ Intlawulo ifunyenwe! Nantsi i-CV yakho. Ithamsanqa! 💪',
    writing: '⏳ Ndibhala i-CV yakho… oku kuthatha malunga nemizuzwana engama-20.',
    heard: '🎙️ Ndivile: "{text}"',
    noVoice: '🎙️ Andikakwazi ukumamela ii-voice note okwangoku. Nceda ubhale impendulo yakho.',
    textOnly: 'Nceda uphendule ngomyalezo obhaliweyo.',
    error: 'Uxolo, kukho into engahambanga kakuhle kwicala lethu. Nceda uthumele kwakhona impendulo yakho yokugqibela.',
  },

  st: {
    shareIntro: "💸 *Mema metswalle, o lefe ho fokola!* Fetisetsa molaetsa o ka tlase ho metswalle, lelapa kapa dihlopha tsa WhatsApp.\n• Metswalle e sebedisang lehokela la hao e lefa *R{invited}* sebakeng sa R{full}.\n• Ha metswalle e *{needed}* e se e lefile di-CV tsa yona, {reward}.\n\nHo fihlela jwale: metswalle e *{count} ho e {needed}*.",
    rewardPrice: "ya hao le yona e tla bitsa *R{invited}*",
    rewardCredit: "o fumana *phokotso ya R{credit}* tefong ya hao e latelang",
    rewardDone: "o se o fumane moputso wa hao 🎉",
    shareForward: "📄 *O hloka CV?* Ya ka ke e entse ho WhatsApp ka CVuma. E potlako, mme o ka araba ka Senyesemane, isiZulu, isiXhosa kapa Sesotho.\nTobetsa mona ho qala mme o lefe *R{invited}* sebakeng sa R{full}:\n👉 {link}",
    shareTip: "💸 Lefa *R{invited}* sebakeng sa R{full}: araba ka *SHARE* mme o meme metswalle e {needed}.",
    refProgress: "✅ *{friend}* o phethile CV ya hae a sebedisa lehokela la hao! Ke metswalle e *{count} ho e {needed}*.",
    refUnlocked: "🎉 Metswalle e {needed} e lefile ka lehokela la hao, kahoo *CV ya hao jwale e bitsa R{invited}*! Araba ka *CV* ho e fumana.",
    refCredit: "🎉 Metswalle e {needed} e lefile ka lehokela la hao! O fumane *phokotso ya R{credit}* tefong ya hao e latelang (jwalo ka ntjhafatso ka mora matsatsi a 30).",
    closed: "🚧 *CVuma* ha e e so bulelwe setjhaba. Re ntse re e leka mme re tla e bula haufinyane. Re a leboha ka mamello ya hao!",
    editMore: "✅ E bolokilwe. Ho na le se seng seo o batlang ho se fetola? Araba ka nomoro:\n{list}\n\nAraba ka *DONE* ha o qetile, ke tla o etsetsa CV ya hao e ntjha.",
    newPerson: "Sena se bonahala e le CV ya *motho e mong*. Tefo ya hao ke ya CV ya motho a le mong. Haeba o tswela pele, ena e tla ba CV e ntjha mme e bitsa *R{price}*.\nAraba ka *E* ho tswela pele, kapa *CANCEL* ho boloka CV ya hao kamoo e leng kateng.",
    expired: "Matsatsi a hao a *30* a diphetoho tsa mahala a fedile. Ho fetola CV ya hao, ho etsa mofuta bakeng sa mosebetsi o mong kapa ho ngola mangolo a kopo, lefa *R{price}* bakeng sa matsatsi a mang a 30.",
    paid30: "O ka fetola CV ya hao, wa etsa mefuta bakeng sa mesebetsi e meng le ho ngola mangolo a kopo *mahala matsatsi a 30 a tlang*.",
    notClear: "Tshwarelo, ha ke a utlwisisa seo. Ka kopo araba hape ka mantswe a hao:",
    tooLong: "Seo se selelele haholo. Ka kopo romela karabo e kgutshwane (dipolelo tse mmalwa feela):",
    badLicence: "Ka kopo araba ka khoutu ya laesense ya hao (mohl. *Code 8*, *Code 10*, *Code 14*), *learner's* haeba o na le learner's feela, kapa *TJHE*.",
    afterCv: "Seo se fumaneha hang ha CV ya hao e phethilwe. Ha re tswelle:",
    helpIntro: "Sena ke seo nka se etsang. Tobetsa *Dikgetho* ka tlase mme o kgethe e le nngwe, kapa o ngole lentswe ka ditlhaku tse kgolo.",
    helpButton: "Dikgetho",
    letterAsk: "✉️ Ha re ngole *lengolo la hao la kopo (cover letter)*. Ke la *mosebetsi ofe* le *khampani efe*? (mohl. Cashier ho Shoprite Soweto)",
    letterAd: "Kopitsa mme o kgomaretse *papatso ya mosebetsi* (kapa dintho tse ka sehloohong tse hlokahalang) hore lengolo la hao le tsamaellane le yona.\nAraba ka *FETA* haeba o se na yona.",
    letterWriting: "⏳ Ke ngola lengolo la hao… sena se nka metsotswana e ka bang 20.",
    letterReady: "✉️ Lengolo la hao la mosebetsi wa *{job}* le se le loketse (ka Senyesemane). PDF e ka tlase. Mongolo ke ona, haeba o hloka ho o kgomaretsa ho imeile:",
    letterAgain: "Araba ka *LETTER* nako efe kapa efe ho ngolla mosebetsi o mong.",
    letterTip: "✉️ O hloka *lengolo la kopo (cover letter)*? Araba ka *LETTER*.",
    letterPayFirst: "✉️ Mangolo a kopo a kenyeleditswe hang ha CV ya hao e lefuwe.",
    subjects: "O ithutile *dithuto* dife sekolong? Kenya le dimaka tsa hao haeba o di tseba. (mohl. Maths 55%, English 68%, Accounting, Life Sciences)\nAraba ka *FETA* haeba o sa batle ho bolela.",
    certificates: "Na o na le *disetifikeiti, dilaesense kapa dithuto tse kgutshwane*? (mohl. PSIRA Grade C, laesense ya forklift, First Aid Level 1, ho sebetsana le dijo, thuto ya SETA, trade test)\nLaesense ya ho kganna e tla botswa hamorao. Araba ka *FETA* haeba o se na tsona.",
    transport: "Na o na le *dipalangwang tsa hao* (koloi kapa sethuthuthu seo o ka se sebedisang ho ya mosebetsing)? Araba ka *E* kapa *TJHE*.",
    shifts: "Na o ikemiseditse ho sebetsa *di-shift, mafelong a beke le matsatsing a phomolo a setjhaba*? Araba ka *E* kapa *TJHE*.",
    relocate: "Na o ikemiseditse *ho fallela toropong e nngwe* bakeng sa mosebetsi? Araba ka *E* kapa *TJHE*.",
    editMenu: "✏️ O batla ho fetola eng? Araba ka nomoro:\n{list}\n\nAraba ka *CANCEL* hore CV ya hao e dule e le kamoo e leng kateng.",
    editCancelled: "Ha ho letho le fetotsweng. CV ya hao e ntse e loketse. Araba ka *CV* ho e fumana.",
    editLater: "O ka fetola dikarabo tsa hao ka *EDIT* ha CV ya hao e se e phethilwe. Ha re tswelle:",
    editTip: "✏️ Ho na le seo o batlang ho se lokisa? Araba ka *EDIT*.",
    applyTips: "📌 *Malebela a ho etsa dikopo*\n• Dipapatso tse ngata tsa mesebetsi di kopa *dikopi tse netefaditsweng (certified)* tsa ID ya hao le setifikeiti sa thuto ya hao e phahameng. Di netefatse seteisheneng sa sepolesa (mahala) mme o boloke dikopi tse mmalwa.\n• Bala papatso hantle mme o etse seo e se kopang (nomoro ya referense, sehlooho sa imeile, letsatsi la ho kwala).\n• Romela CV ya hao e le PDF, eseng setshwantsho sa yona.\n• Dula o butse mohala wa hao mme o arabe dinomoro tseo o sa di tsebeng. Bahiri hangata ba a letsa.\n• ⚠️ *O se ke wa lefa* motho ho fumana mosebetsi. Bahiri ba nnete ha ba lefise bakeng sa di-interview, thupelo kapa diaparo tsa mosebetsi.",
    jobAsk: 'CV ena e ntjha ke ya *mosebetsi ofe*? (mohl. mohlwekisi, molebedi wa tshireletso, mopaki)\nKapa o arabe ka *ENG KAPA ENG* haeba o batla *CV ya kakaretso* e lokelang mosebetsi ofe kapa ofe.',
    jobTip: '💡 O etsa kopo ya *mosebetsi o fapaneng*? Araba ka *JOB* nako efe kapa efe, ke tla o etsetsa CV e lokelang mosebetsi oo. Ha o hloke ho araba dipotso tsohle hape.',
    rewriting: '⏳ Ke ngola CV ya hao botjha bakeng sa mosebetsi ona…',
    welcome:
      '👋 Dumela! Ke *CVuma*. Ke tla o botsa dipotso tse kgutshwane, ebe ke fetola dikarabo tsa hao hore e be CV ya maemo a hodimo (PDF).\n\n' +
      'Ho nka metsotso e ka bang 5 ho isa ho 10. Ngola feela dikarabo tsa hao ka mantswe a hao.\n\n' +
      '🔒 Dintlha tsa hao di sebediswa feela ho etsa CV ya hao. Di hlakolwa ka bo tsona ka mora dikgwedi tse 6, kapa o arabe ka *DELETE* nako efe kapa efe ho hlakola tsohle.\n\n' +
      '📄 CV ya hao e tla ngolwa ka Senyesemane, hobane bahiri ba e batla jwalo.\n\n' +
      'Araba ka *E* hore re qale.',
    langSet: 'Ho lokile, re tla tswela pele ka Sesotho. 👍',
    notReady: 'Ha ho bothata. Araba ka *E* nako efe kapa efe ha o se o loketse ho qala.',
    name: 'Ho lokile! *Lebitso la hao le felletseng* ke mang? (mohl. Thandiwe Nkosi)',
    badName: 'Ka kopo romela lebitso la hao le felletseng, mohl. Thandiwe Nkosi.',
    phoneConfirm:
      'Na bahiri ba ka o letsetsa ho *{phone}* (nomoro eo o qoqang ka yona hona jwale)?\n' +
      'Araba ka *E*, kapa o ngole *nomoro e nepahetseng* haeba e fapane.',
    phone: 'Ke *nomoro efe ya mohala* eo bahiri ba lokelang ho o letsetsa ho yona? (mohl. 072 123 4567)',
    badPhone: 'Nomoro eo e bonahala e le kgutshwane haholo. Ka kopo leka hape, mohl. 072 123 4567.',
    email: '*Aterese ya hao ya imeile* ke efe? Araba ka *FETA* haeba o se na yona.',
    badEmail: 'Seo ha se bonahale e le imeile. Leka hape kapa o arabe ka *FETA*.',
    nationality: '*Bochaba ba hao* ke bofe? Araba ka nomoro:\n1. Ke wa Afrika Borwa\n2. Bo bong',
    nationalityOther: 'Ngola *bochaba ba hao* (mohl. Zimbabwean, Mozambican).',
    idNumber:
      'Ke efe *nomoro ya ID ya hao ya Afrika Borwa*? E na le dinomoro tse *13* (mohl. 800101 5009 08 7).\n' +
      'E sebediswa feela ho CV ya hao. Araba ka *FETA* haeba o sa batle ho e kenya.',
    idOther: 'Ke efe *nomoro ya ID kapa ya phasepoto*? Araba ka *FETA* haeba o sa batle ho e kenya.',
    idLength: 'Seo se na le dinomoro tse {n}. Nomoro ya ID ya Afrika Borwa e na le dinomoro tse *13* hantle.',
    idDate: 'Dinomoro tse 6 tsa pele tsa nomoro ya ID ke letsatsi la hao la tswalo (YYMMDD), mme tsena ha di etse letsatsi la nnete.',
    idCheck: 'Nomoro eo ya ID ha e fete tlhahlobo ya nomoro ya ho qetela, kahoo e nngwe ya dinomoro e ka nna ya ngolwa hampe.',
    idRetry: 'Ka kopo romela hape nomoro ya ID ya dinomoro tse 13, kapa o arabe ka *FETA*.',
    location: 'O *dula kae*? Sebaka le toropo di lekane (mohl. Soweto, Johannesburg).',
    target: 'O batla *mosebetsi ofe*? (mohl. kheshiara, mosebeletsi wa kakaretso, tlelereke, mokganni)\n\nKapa o arabe ka *ENG KAPA ENG* haeba o batla *CV ya kakaretso* eo o ka e romelang bakeng sa mosebetsi ofe kapa ofe.',
    eduLevel: '*Thuto ya hao e phahameng ka ho fetisisa* ke efe? Araba ka nomoro:',
    eduSchool:
      'Jwale dikolo le dikholeje tsa hao. Re tla etsa *se le seng ka nako*, re qale ka sa *morao-rao*. Ke tla botsa ka tse ding ka mora sena.\n\n' +
      'Romela *lebitso la sekolo kapa kholeje*, *seo o ithutileng sona kapa kereiti eo o e fetileng*, le *selemo seo o qetileng ka sona*.\n' +
      'Haeba *o sa ntse o ithuta* moo, ngola seo sebakeng sa selemo.\n' +
      '(mohl. Tshwane North TVET College, N4 Business Management, 2023)\n' +
      '(mohl. University of Johannesburg, BCom Accounting, ke sa ntse ke ithuta)',
    eduSchoolNext:
      'Romela *sekolo kapa kholeje e latelang*: lebitso, seo o ithutileng sona kapa kereiti eo o e fetileng, le selemo seo o qetileng ka sona (kapa *ke sa ntse ke ithuta*).\n' +
      '(mohl. Thuto High School, Matric, 2020)',
    eduMore: 'E bolokilwe ✅ Na ho na le *sekolo kapa kholeje e nngwe* eo o batlang e be ho CV ya hao? Araba ka *E* kapa *TJHE*.',
    expAsk:
      'Na o kile wa *sebetsa*? Di-piece job, mosebetsi wa nakwana, boithaopo le ho thusa kgwebong ya lelapa kaofela di a balwa. Araba ka *E* kapa *TJHE*.',
    expRole:
      'Re tla kenya mesebetsi ya hao *o le mong ka nako*, re qale ka mosebetsi wa hao wa *morao-rao*. Ke tla botsa ka e meng ka mora ona.\n\n' +
      '*Mosebetsi* oo o ne o bitswa eng, kapa o ne o etsang? (mohl. Cashier, mohlatswi wa dikoloi)',
    expRoleNext: 'Mosebetsi wa {n}: *Mosebetsi ona* o ne o bitswa eng? (mohl. Shelf packer)',
    expWhere: 'O ne o sebetsa *kae*, mme *neng*? (mohl. Shoprite Soweto, Jan 2023 – Aug 2024)',
    expWhen: 'O ne o sebetsa moo neng? Ngola *dikgwedi le dilemo* (mohl. Oct 2026 – Dec 2026), kapa o re *ke sa ntse ke sebetsa*. Araba *SKIP* haeba o sa hopole.',
    eduProgress: 'Katleho dithutong tsa hao! 📚 *O lebelletse ho qeta neng*, mme na o na le *diphetho* hajoale? (mohl. 2028, di-distinction tse 8, karolelano ya 86%)\nAraba *SKIP* haeba ho se jwalo.',
    expDuties: 'Ka mantswe a hao, o ne o etsang mosebetsing ona?',
    expMore: 'Mosebetsi wa {n} o bolokilwe ✅ Na o na le *mosebetsi o mong* oo o ka o kenyang? Araba ka *E* kapa *TJHE*.',
    skills: 'O *tseba ho etsa eng hantle*? Ngola bokgoni bo seng bokae. (mohl. tshebeletso ya bareki, ho sebetsana le tjhelete, ho pheha, Excel)',
    achievements:
      'Na ho na le *dikatleho* tseo o ikgantshang ka tsona? (mohl. Mosebeletsi wa kgwedi, moemedi wa tlelase, setifikeiti sa thuso ya pele, kaptene wa dipapadi)\n' +
      'Araba ka *FETA* haeba di le siyo.',
    interests: 'Na ho na le seo o se etsang *ka nako ya hao ya phomolo* se bontshang hore o motho ya jwang? (mohl. khwaere ya kereke, ho kwetlisa bana bolo, boithaopo, ho lokisa mehala, ho baka ho rekisa)\nAraba ka *FETA* haeba ho se letho.',
    languages: 'O bua *dipuo* dife? (mohl. Sesotho, Senyesemane, isiZulu)',
    licence: 'Na o na le *laesense ya ho kganna*? Araba ka khoutu (mohl. Code 10) kapa *TJHE*.',
    pdp: 'Na o boetse o na le *PDP* (Professional Driving Permit)? Araba ka *E* kapa *TJHE*.',
    availability: 'O ka qala ho sebetsa *neng*? (mohl. Hang-hang, kapa 1 December)',
    references:
      'Fana ka *batho ba ka o tiisetsang* (references), a le mong kapa ba babedi, e mong le e mong moleng wa hae: *lebitso*, *ba o tseba jwang*, *nomoro ya mohala* le *imeile* (haeba ba na le yona).\n' +
      '(mohl. Mr S. Dlamini, mookamedi wa ka wa pele, 082 555 1234, s.dlamini@gmail.com)\n' +
      'Araba ka *FETA* haeba o se na bona.',
    pickNumber: 'Ka kopo araba ka nomoro ho tloha ho 1 ho isa ho {max}.',
    yesNo: 'Ka kopo araba ka *E* kapa *TJHE*.',
    maxSchools: 'Ke dikolo tse {n} tseo, di lekane bakeng sa leqephe le le leng 👍',
    maxJobs: 'Ke mesebetsi e {n} eo, e lekane bakeng sa leqephe le le leng 👍',
    welcomeBack: 'Re a o amohela hape! 👋 Ha re tswelle.',
    deleted: '🗑️ Dintlha tsohle tsa hao le CV ya hao di hlakotswe. Romela *HI* nako efe kapa efe ho qala hape.',
    help:
      'Ditaelo:\n*RESTART* – qala CV ya hao botjha\n*DELETE* – hlakola dintlha tsohle tsa hao\n*CV* – fumana lehokela la CV ya hao hape\n*EDIT* – fetola karabo ho CV ya hao\n*LETTER* – ngola lengolo la kopo la mosebetsi\n*SHARE* – mema metswalle o lefe ho fokola\n*JOB* – etsa CV bakeng sa mosebetsi o mong\n' +
      '*LANGUAGE* – fetola puo\n*ABOUT* – ke mang ya entseng CVuma\n*HELP* – molaetsa ona',
    about:
      'ℹ️ *CVuma* e thehilwe ke *{founder}* ho thusa batho ba batlang mosebetsi Afrika Borwa ho fumana CV ya maemo a hodimo kapele le ka theko e tlase, ka kotloloho ho WhatsApp.',
    doneAgain: 'CV ya hao e se e loketse, {name}.',
    ready: '✨ CV ya hao e se e loketse, {name}! Kakaretso ya yona ke ena (ka Senyesemane):',
    footer: '_CVuma – e thehilwe ke {founder}_',
    payHere:
      'Ho jarolla CV ya hao ya PDF, lefa *R{price}* mona:\n{link}\n\n' +
      'Lefa ka karete, Instant EFT kapa SnapScan. CV ya hao e tla romelwa mona hang ha tefo e atlehile.',
    hereCv: '📄 CV ya hao ke ena. Mahlohonolo dikopong tsa hao! 💪',
    paid: '✅ Tefo e amohetswe! CV ya hao ke ena. Mahlohonolo! 💪',
    writing: '⏳ Ke ngola CV ya hao… sena se nka metsotswana e ka bang 20.',
    heard: '🎙️ Ke utlwile: "{text}"',
    noVoice: '🎙️ Ha ke so kgone ho mamela di-voice note. Ka kopo ngola karabo ya hao.',
    textOnly: 'Ka kopo araba ka molaetsa o ngotsweng.',
    error: 'Tshwarelo, ho na le ho hong ho sa tsamaeng hantle ka lehlakoreng la rona. Ka kopo romela karabo ya hao ya ho qetela hape.',
  },
};

// EDIT menu: what each number changes (same order in every language).
export const EDIT_LABELS = {
  en: ['Name', 'Phone number', 'Email', 'Nationality & ID', 'Area where you live', 'Job you want', 'Education', 'Work experience', 'Skills', 'Achievements', 'Certificates & courses', 'Free-time interests', 'Languages', "Driver's licence", 'Transport, shifts & relocation', 'Availability', 'References'],
  zu: ['Igama', 'Inombolo yocingo', 'I-email', 'Ubuzwe nomazisi', 'Indawo ohlala kuyo', 'Umsebenzi owufunayo', 'Imfundo', 'Ulwazi lomsebenzi', 'Amakhono', 'Okuzuzile', 'Izitifiketi nezifundo', 'Okwenzayo ngesikhathi sokuphumula', 'Izilimi', 'Ilayisensi yokushayela', 'Ukuhamba, ama-shift nokuthutha', 'Ungaqala nini', 'Abakufakazelayo (References)'],
  xh: ['Igama', 'Inombolo yomnxeba', 'I-imeyile', 'Ubuzwe nesazisi', 'Indawo ohlala kuyo', 'Umsebenzi owufunayo', 'Imfundo', 'Amava omsebenzi', 'Izakhono', 'Iimpumelelo', 'Izatifikethi nezifundo', 'Izinto ozenzayo ngexesha lokuphumla', 'Iilwimi', 'Ilayisensi yokuqhuba', 'Izithuthi, ii-shift nokufuduka', 'Unokuqala nini', 'Abakungqinelayo (References)'],
  st: ['Lebitso', 'Nomoro ya mohala', 'Imeile', 'Bochaba le ID', 'Sebaka seo o dulang ho sona', 'Mosebetsi oo o o batlang', 'Thuto', 'Boiphihlelo ba mosebetsi', 'Bokgoni', 'Dikatleho', 'Disetifikeiti le dithuto', 'Seo o se etsang ka nako ya phomolo', 'Dipuo', 'Laesense ya ho kganna', 'Dipalangwang, di-shift le ho falla', 'O ka qala neng', 'Ba o tiisetsang (References)'],
};

// t('zu', 'expMore', { n: 2 }) -> text in that language (falls back to English)
export function t(lang, key, vars = {}) {
  const str = (S[lang] && S[lang][key]) ?? S.en[key];
  if (str === undefined) throw new Error('Missing text: ' + key);
  return str.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
}

// Makes sure every language has every key (used by the test script).
export function missingKeys() {
  const out = [];
  for (const lang of LANGS) for (const key of Object.keys(S.en)) if (!(key in S[lang])) out.push(`${lang}.${key}`);
  return out;
}
