// philo/data_curriculum.js — Philosophy program structure (same shape as arabic/data_curriculum.js,
// minus the "category" level).
// Hierarchy: year → section → module → [submodule] → lesson → [texts]
//
// - A module has EITHER `submodules` (stored as `subsections`, the key the Arabic launcher already
//   understands) OR direct `lessons: [...]`.
// - A lesson page links to its texts; every text has its own page.
// - Years: only 3rd and 4th secondary (y3s, y4s). Sections: letters, maths, sci, eco.
// - File naming (PhiH_ prefix, one folder per lesson):
//     with submodule : /philo/<year>/<section>/<module>/<submodule>/<lesson>/PhiH_<YEAR>_<SEC>_<module>_<submodule>_<lesson>.html
//                      …/PhiH_<YEAR>_<SEC>_<module>_<submodule>_<lesson>_text<N>.html
//     no submodule   : /philo/<year>/<section>/<module>/<lesson>/PhiH_<YEAR>_<SEC>_<module>_<lesson>.html
//                      …/PhiH_<YEAR>_<SEC>_<module>_<lesson>_text<N>.html
//   YEAR = 3SY | 4SY ; SEC = secLit | secMath | secSci | secEco
// - The same programme is cloned into the four sections; make them differ by giving
//   `makeYear` a different program per section.

const L = (ar, fr, en) => ({ ar, fr, en });
const T = (id, author, ar, fr, en) => ({ id, author, name: L(ar, fr, en) });

const SECTIONS = [
  { id: 'letters', code: 'secLit',  name: L('آداب', 'Lettres', 'Letters') },
  { id: 'maths',   code: 'secMath', name: L('رياضيات', 'Maths', 'Maths') },
  { id: 'sci',     code: 'secSci',  name: L('علوم', 'Sciences', 'Sciences') },
  { id: 'eco',     code: 'secEco',  name: L('اقتصاد', 'Économie', 'Economy') }
];

// Compact builders: lesson(name, texts?) ; chapter(name, [lessons]) ; theme(...)
const les = (ar, fr, en, texts) => ({ name: L(ar, fr, en), texts: texts || [] });
const chap = (ar, fr, en, lessons) => ({ name: L(ar, fr, en), lessons });

function makeGrade3Program() {
  return [
    { icon: '🌅', name: L('الحياة اليومية والوعي', 'Quotidien et conscience', 'Everyday life and awareness'),
      submodules: [
        chap('المألوف واليومي', 'Le quotidien', 'The everyday', [
          les('الرتابة والاستهلاك', 'Monotonie et consommation', 'Monotony and consumption', [
            T('text1', 'jaspers',     'ياسبرز: الرتابة اليومية', 'Jaspers : la monotonie', 'Jaspers: daily monotony'),
            T('text2', 'adorno',      'أدورنو: الاستهلاك', 'Adorno : la consommation', 'Adorno: consumption'),
            T('text3', 'pascal',      'باسكال: الترفيه', 'Pascal : le divertissement', 'Pascal: entertainment'),
            T('text4', 'baudrillard', 'بودريار: وسائل الإعلام', 'Baudrillard : les médias', 'Baudrillard: the media')
          ]),
          les('الترفيه والإلهاء', 'Divertissement', 'Entertainment and distraction')
        ]),
        chap('اليقين', 'La certitude', 'Certitude', [les('اليقين والشك', 'Certitude et doute', 'Certainty and doubt')]),
        chap('الوهم', "L'illusion", 'Illusion', [les('الوهم والحقيقة', 'Illusion et vérité', 'Illusion and truth')]),
        chap('الدعاية والقيم', 'Propagande et valeurs', 'Propaganda and values', [
          les('الدعاية', 'La propagande', 'Propaganda'),
          les('الاغتراب', "L'aliénation", 'Alienation'),
          les('التعصب', 'Le fanatisme', 'Fanaticism'),
          les('القيم', 'Les valeurs', 'Values')
        ])
      ] },
    { icon: '🧭', name: L('منهج التفكير', 'Méthode de pensée', 'Method of thinking'),
      submodules: [
        chap('المغالطات', 'Les sophismes', 'Fallacies', [
          les('التعميم المتسرع', 'Généralisation hâtive', 'Hasty generalisation'),
          les('السبب الزائف', 'Fausse cause', 'False cause'),
          les('مغالطة الشخص', "Attaque contre la personne", 'Attack on the person'),
          les('الخيار الزائف', 'Faux dilemme', 'False dilemma')
        ]),
        chap('تقنيات الكتابة الفلسفية', "Techniques de l'écriture", 'Techniques of philosophical writing', [
          les('بناء الإشكالية', 'Problématisation', 'Problematisation'),
          les('تحديد المفهوم', 'Définition', 'Definition'),
          les('الحجاج', 'Argumentation', 'Argumentation'),
          les('التحليل', 'Analyse', 'Analysis'),
          les('التأسيس', 'Fondement', 'Foundation')
        ]),
        chap('العقل والحوار', 'Raison et dialogue', 'Reason and dialogue', [
          les('العقل', 'La raison', 'Reason'),
          les('الحوار', 'Le dialogue', 'Dialogue'),
          les('النقد', 'La critique', 'Criticism')
        ])
      ] },
    { icon: '🔥', name: L('الالتزام', 'Engagement', 'Commitment'),
      lessons: [
        les('الاستقلالية', 'Autonomie', 'Autonomy'),
        les('الإيديولوجيا', 'Idéologie', 'Ideology'),
        les('الشجاعة', 'Courage', 'Courage'),
        les('المسؤولية', 'Responsabilité', 'Responsibility')
      ] },
    { icon: '📜', name: L('دراسة نص', 'Étude de texte', 'Text study'),
      lessons: [les('منهجية دراسة نص', "Méthode d'étude de texte", 'How to study a text')] }
  ];
}

function makeGrade4Program() {
  return [
    { icon: '🧬', name: L('الإنسان', "L'être humain", 'The human being'),
      submodules: [
        chap('الوعي', 'La conscience', 'Consciousness', [les('الوعي واللاوعي', 'Conscience et inconscient', 'Consciousness and the unconscious')]),
        chap('الشخص والهوية', "La personne et l'identité", 'Person and identity', [les('الهوية', "L'identité", 'Identity')]),
        chap('اللغة والتواصل', 'Langage et communication', 'Language and communication', [les('اللغة', 'Le langage', 'Language')])
      ] },
    { icon: '🔬', name: L('العلم', 'La science', 'Science'),
      submodules: [
        chap('مناهج العلم', 'Méthodes scientifiques', 'Scientific methods', [
          les('ما هو العلم؟', "Qu'est-ce que la science ?", 'What is science?'),
          les('المنهج التجريبي', 'La méthode expérimentale', 'The experimental method'),
          les('الرياضيات والمنطق', 'Mathématiques et logique', 'Mathematics and logic')
        ]),
        chap('العلم والأخلاق', 'Science et éthique', 'Science and ethics', [les('أخلاقيات العلم', 'Éthique de la science', 'Ethics of science')]),
        chap('العلم والمجتمع', 'Science et société', 'Science and society', [
          les('التقنية والمجتمع', 'Technique et société', 'Technology and society'),
          les('العلم والفلسفة', 'Science et philosophie', 'Science and philosophy')
        ])
      ] },
    { icon: '⚖️', name: L('القيم', 'Les valeurs', 'Values'),
      submodules: [
        chap('الحرية', 'La liberté', 'Freedom', [les('الحرية والحتمية', 'Liberté et déterminisme', 'Freedom and determinism')]),
        chap('العدالة', 'La justice', 'Justice', [les('العدالة', 'La justice', 'Justice')]),
        chap('الحقيقة', 'La vérité', 'Truth', [les('الحقيقة والتسامح', 'Vérité et tolérance', 'Truth and tolerance')]),
        chap('الجمال', 'La beauté', 'Beauty', [les('الفن والجمال', 'Art et beauté', 'Art and beauty')])
      ] },
    { icon: '📜', name: L('دراسة نص', 'Étude de texte', 'Text study'),
      lessons: [les('منهجية دراسة نص', "Méthode d'étude de texte", 'How to study a text')] }
  ];
}

// Build one section's module list (fresh objects each call): assigns ids, labels and links.
const PREFIX = 'PhiH';
// No Philo lesson pages exist yet. While this is false every lesson and text gets `link: null`
// (the app shows "Coming soon"). Set it to true once tools/lesson-generator.html has produced the pages.
const PAGES_READY = true;
function buildSection(program, yearId, yearCode, section) {
  const dir = `/philo/${yearId}/${section.id}`;
  const pageOf = (parts, lessonId, textN) =>
    `${dir}/${parts.join('/')}/${lessonId}/${[PREFIX, yearCode, section.code, ...parts, lessonId].join('_')}${textN ? `_text${textN}` : ''}.html`;
  const lessonOf = (l, i, parts) => {
    const id = `lesson${i + 1}`;
    const o = { id, name: l.name, link: PAGES_READY ? pageOf(parts, id) : null };
    if (l.texts && l.texts.length) {
      o.texts = l.texts.map((t, k) => ({ ...t, id: `text${k + 1}`, link: PAGES_READY ? pageOf(parts, id, k + 1) : null }));
    }
    return o;
  };
  return program.map((m, mi) => {
    const mid = `module${mi + 1}`;
    const mod = { id: mid, icon: m.icon, name: m.name };
    if (m.submodules) {
      mod.subsections = m.submodules.map((s, si) => {
        const sid = `submodule${si + 1}`;
        return { id: sid, name: s.name, lessons: s.lessons.map((l, i) => lessonOf(l, i, [mid, sid])) };
      });
    } else {
      mod.lessons = m.lessons.map((l, i) => lessonOf(l, i, [mid]));
    }
    return mod;
  });
}

function makeYear(def, program) {
  const bySection = {};
  SECTIONS.forEach((s) => { bySection[s.id] = buildSection(program(), def.id, def.code, s); });
  return {
    id: def.id, level: 'secondary', icon: def.icon, name: def.name,
    lightModePalette: def.light, darkModePalette: def.dark,
    sections: SECTIONS.map((s) => ({ id: s.id, name: s.name })),
    modulesBySection: bySection
  };
}

window.CURRICULUM = {
  years: [
    makeYear({ id: 'y3s', code: '3SY', icon: '3️⃣', name: L('السنة الثالثة ثانوي', '3ᵉ année secondaire', 'Year 3 · Secondary'),
      light: { accent: '#6b4dab', iconBg: '#f3eefb' }, dark: { accent: '#a78bfa', iconBg: '#1e1b2e' } }, makeGrade3Program),
    makeYear({ id: 'y4s', code: '4SY', icon: '4️⃣', name: L('السنة الرابعة ثانوي', '4ᵉ année secondaire', 'Year 4 · Secondary'),
      light: { accent: '#0e7490', iconBg: '#e6f5f8' }, dark: { accent: '#22d3ee', iconBg: '#14262a' } }, makeGrade4Program)
  ]
};
