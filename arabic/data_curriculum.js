// arabic/data_curriculum.js — Tunisian program structure.
// Hierarchy: year → [section] → category → module → [subsection] → lesson
//
// - Years with a `sections` array (Y2/Y3/Y4 secondary) show a section picker first.
// - A module can have either:
//     • `lessons: [...]`  — direct lessons, OR
//     • `subsections: [{ id, name, lessons }, ...]` — split into sub-groups.
//   Subsections are OPTIONAL and DIFFERENT from "sections of secondary education"
//   which are the branches (economy / maths / sciences / letters).
//
// All `link` values are absolute paths. Relative paths are resolved by the
// launcher against /arabic/.

const TXT = (n) => ({
  en: `Text ${n}`,
  fr: `Texte ${n}`,
  ar: ['النص الأول','النص الثاني','النص الثالث','النص الرابع'][n-1] || `النص ${n}`
});

window.CURRICULUM = {
  years: [

    // ── Basic years (5–9) ──────────────────────────────────────
    {
      id: 'y5b', level: 'basic', icon: '📗',
      name: { en: 'Year 5 · Basic', fr: '5ᵉ année de base', ar: 'السنة الخامسة أساسي' },
      lightModePalette: { accent: '#0a7d5a', iconBg: '#e6f4ef' },
      darkModePalette:  { accent: '#2dd4a8', iconBg: '#1a2e27' },
      categories: {}   // fill in when ready
    },
    {
      id: 'y6b', level: 'basic', icon: '📘',
      name: { en: 'Year 6 · Basic', fr: '6ᵉ année de base', ar: 'السنة السادسة أساسي' },
      lightModePalette: { accent: '#0d9488', iconBg: '#e6f5f3' },
      darkModePalette:  { accent: '#2dd4bf', iconBg: '#14261f' },
      categories: {}
    },
    {
      id: 'y7b', level: 'basic', icon: '📙',
      name: { en: 'Year 7 · Basic', fr: '7ᵉ année de base', ar: 'السنة السابعة أساسي' },
      lightModePalette: { accent: '#2563eb', iconBg: '#eef2ff' },
      darkModePalette:  { accent: '#60a5fa', iconBg: '#1a2030' },
      // Path convention: <app>/<yearId>/<catId>/<moduleId>/<lessonId>.html
      // Files should be moved from year7/module1/ to year7/catLiterature/module1/
      categories: {
        literature: {
          id: 'catLiterature', icon: '📖',
          name: { en: 'Literature', fr: 'Littérature', ar: 'الأدب' },
          modules: [
            {
              id: 'module1',
              name: { en: 'Module 1', fr: 'Module 1', ar: 'الوحدة 1' },
              lessons: [
                { id: 'lesson1', name: { en: 'Lesson 1 — Introduction', fr: 'Leçon 1 — Introduction', ar: 'الدرس الأول — مقدمة' },
                  link: '/arabic/year7/catLiterature/module1/lesson1.html' },
                { id: 'lesson2', name: { en: 'Lesson 2 — Practice', fr: 'Leçon 2 — Exercices', ar: 'الدرس الثاني — تمارين' },
                  link: '/arabic/year7/catLiterature/module1/lesson2.html' }
              ]
            }
          ]
        }
      }
    },
    {
      id: 'y8b', level: 'basic', icon: '📕',
      name: { en: 'Year 8 · Basic', fr: '8ᵉ année de base', ar: 'السنة الثامنة أساسي' },
      lightModePalette: { accent: '#4f46e5', iconBg: '#f1effa' },
      darkModePalette:  { accent: '#818cf8', iconBg: '#1c1b30' },
      categories: {}
    },
    {
      id: 'y9b', level: 'basic', icon: '📔',
      name: { en: 'Year 9 · Basic', fr: '9ᵉ année de base', ar: 'السنة التاسعة أساسي' },
      lightModePalette: { accent: '#7c3aed', iconBg: '#f3eefb' },
      darkModePalette:  { accent: '#a78bfa', iconBg: '#1e1b2e' },
      categories: {}
    },

    // ── Secondary years (1–4) ──────────────────────────────────
    {
      id: 'y1s', level: 'secondary', icon: '📚',
      name: { en: 'Year 1 · Secondary', fr: '1ʳᵉ année secondaire', ar: 'السنة الأولى ثانوي' },
      lightModePalette: { accent: '#d97706', iconBg: '#fdf4ea' },
      darkModePalette:  { accent: '#fbbf24', iconBg: '#2a2016' },
      // No sections — one shared program
      categories: {
        literature: {
          id: 'catLiterature', icon: '📖',
          name: { en: 'Literature', fr: 'Littérature', ar: 'الأدب' },
          modules: [
            {
              id: 'module1',
              name: { en: 'Ghazal poetry — first Hijri century',
                      fr: 'Poésie ghazal — Ier siècle hégirien',
                      ar: 'شعر الغزل في القرن الأول الهجري' },
              subsections: [
                {
                  id: 'subJamil',
                  name: { en: 'Jamil B. Ma‘mar', fr: 'Jamil B. Ma‘mar', ar: 'جميل بن معمر' },
                  lessons: [
                    { id: 'lesson1', name: TXT(1), link: '/arabic/AH_1SY_literature_module1_section1_lesson1.html' },
                    { id: 'lesson2', name: TXT(2), link: '/arabic/AH_1SY_literature_module1_section1_lesson2.html' },
                    { id: 'lesson3', name: TXT(3), link: '/arabic/AH_1SY_literature_module1_section1_lesson3.html' }
                  ]
                },
                {
                  id: 'subUmar',
                  name: { en: '‘Umar B. Abī Rabī‘a', fr: '‘Umar B. Abī Rabī‘a', ar: 'عمر ابن أبي ربيعة' },
                  lessons: [
                    { id: 'lesson1', name: TXT(1), link: '/arabic/AH_1SY_literature_module1_section2_lesson1.html' },
                    { id: 'lesson2', name: TXT(2), link: '/arabic/AH_1SY_literature_module1_section2_lesson2.html' },
                    { id: 'lesson3', name: TXT(3), link: '/arabic/AH_1SY_literature_module1_section2_lesson3.html' }
                  ]
                }
              ]
            },
            {
              id: 'module2',
              name: { en: 'Ancient Arabic tale — the parable',
                      fr: 'Conte arabe ancien — la parabole',
                      ar: 'الحكاية المثلية' },
              lessons: [
                { id: 'lesson1', name: TXT(1), link: '/arabic/AH_1SY_literature_module2_lesson1.html' },
                { id: 'lesson2', name: TXT(2), link: '/arabic/AH_1SY_literature_module2_lesson2.html' },
                { id: 'lesson3', name: TXT(3), link: '/arabic/AH_1SY_literature_module2_lesson3.html' }
              ]
            },
            {
              id: 'module3',
              name: { en: 'Contemporary poetry — patriotic poem',
                      fr: 'Poésie contemporaine — poème patriotique',
                      ar: 'الشعر الوطني' },
              lessons: [
                { id: 'lesson1', name: TXT(1), link: '/arabic/AH_1SY_literature_module3_lesson1.html' },
                { id: 'lesson2', name: TXT(2), link: '/arabic/AH_1SY_literature_module3_lesson2.html' },
                { id: 'lesson3', name: TXT(3), link: '/arabic/AH_1SY_literature_module3_lesson3.html' }
              ]
            },
            {
              id: 'module4',
              name: { en: 'Modern tale — the short story',
                      fr: 'Conte moderne — la nouvelle',
                      ar: 'الأقصوصة' },
              lessons: [
                { id: 'lesson1', name: TXT(1), link: '/arabic/AH_1SY_literature_module4_lesson1.html' },
                { id: 'lesson2', name: TXT(2), link: '/arabic/AH_1SY_literature_module4_lesson2.html' },
                { id: 'lesson3', name: TXT(3), link: '/arabic/AH_1SY_literature_module4_lesson3.html' }
              ]
            }
          ]
        },
        communication: {
          id: 'catCommunication', icon: '💬',
          name: { en: 'Communication', fr: 'Communication', ar: 'التواصل' },
          modules: [
            { id: 'module1',
              name: { en: 'Aspects of contemporary life', fr: 'Aspects de la vie contemporaine', ar: 'مظاهر من الحياة المعاصرة' },
              lessons: [
                { id: 'lesson1', name: TXT(1), link: '/arabic/AH_1SY_communication_module1_lesson1.html' },
                { id: 'lesson2', name: TXT(2), link: '/arabic/AH_1SY_communication_module1_lesson2.html' }
              ] },
            { id: 'module2',
              name: { en: 'Sport and values', fr: 'Sport et valeurs', ar: 'الرياضة والقيم' },
              lessons: [
                { id: 'lesson1', name: TXT(1), link: '/arabic/AH_1SY_communication_module2_lesson1.html' },
                { id: 'lesson2', name: TXT(2), link: '/arabic/AH_1SY_communication_module2_lesson2.html' }
              ] },
            { id: 'module3',
              name: { en: 'Music and taste', fr: 'Musique et goût', ar: 'موسيقى وأذواق' },
              lessons: [
                { id: 'lesson1', name: TXT(1), link: '/arabic/AH_1SY_communication_module3_lesson1.html' },
                { id: 'lesson2', name: TXT(2), link: '/arabic/AH_1SY_communication_module3_lesson2.html' }
              ] }
          ]
        },
        language: {
          id: 'catLanguage', icon: '🔤',
          name: { en: 'Language', fr: 'Langue', ar: 'اللغة' },
          modules: [
            { id: 'module1',
              name: { en: 'The sentence — structure and order', fr: 'La phrase — structure et ordre', ar: 'الجملة وتركيبها ورتبتها' },
              lessons: [
                { id: 'lesson1', name: { en: 'The concept of a sentence', fr: 'Le concept de phrase', ar: 'مفهوم الجملة' }, link: '/arabic/AH_1SY_language_module1_lesson1.html' },
                { id: 'lesson2', name: { en: 'Sentence structure', fr: 'Structure de la phrase', ar: 'تركيب الجملة' }, link: '/arabic/AH_1SY_language_module1_lesson2.html' },
                { id: 'lesson3', name: { en: 'Sentence order', fr: 'Ordre de la phrase', ar: 'رتبة الجملة' }, link: '/arabic/AH_1SY_language_module1_lesson3.html' },
                { id: 'lesson4', name: { en: 'Connectors between sentences', fr: 'Connecteurs entre phrases', ar: 'أدوات الربط بين الجمل' }, link: '/arabic/AH_1SY_language_module1_lesson4.html' }
              ] },
            { id: 'module2',
              name: { en: 'The semi-predicative compound', fr: 'Le composé semi-prédicatif', ar: 'المركب شبه الإسنادي' },
              lessons: [
                { id: 'lesson1', name: { en: 'General rules and applications', fr: 'Règles générales et applications', ar: 'قواعد عامة وتطبيقات' }, link: '/arabic/AH_1SY_language_module2_lesson1.html' },
                { id: 'lesson2', name: { en: 'Applications', fr: 'Applications', ar: 'تطبيقات' }, link: '/arabic/AH_1SY_language_module2_lesson2.html' }
              ] },
            { id: 'module3',
              name: { en: 'The relative compound', fr: 'Le composé relatif', ar: 'المركب الموصولي' },
              lessons: [
                { id: 'lesson1', name: { en: 'General rules and applications', fr: 'Règles générales et applications', ar: 'قواعد عامة وتطبيقات' }, link: '/arabic/AH_1SY_language_module3_lesson1.html' },
                { id: 'lesson2', name: { en: 'Applications', fr: 'Applications', ar: 'تطبيقات' }, link: '/arabic/AH_1SY_language_module3_lesson2.html' }
              ] },
            { id: 'module4',
              name: { en: 'Choice, equalisation and conclusion', fr: 'Choix, égalisation et conclusion', ar: 'التخيير والتسوية والاستنتاج' },
              lessons: [
                { id: 'lesson1', name: { en: 'General rules and applications', fr: 'Règles générales et applications', ar: 'قواعد عامة وتطبيقات' }, link: '/arabic/AH_1SY_language_module4_lesson1.html' },
                { id: 'lesson2', name: { en: 'Applications', fr: 'Applications', ar: 'تطبيقات' }, link: '/arabic/AH_1SY_language_module4_lesson2.html' }
              ] },
            { id: 'module5',
              name: { en: 'Exception and restriction', fr: 'Exception et restriction', ar: 'الاستثناء والحصر' },
              lessons: [
                { id: 'lesson1', name: { en: 'General rules and applications', fr: 'Règles générales et applications', ar: 'قواعد عامة وتطبيقات' }, link: '/arabic/AH_1SY_language_module5_lesson1.html' },
                { id: 'lesson2', name: { en: 'Applications', fr: 'Applications', ar: 'تطبيقات' }, link: '/arabic/AH_1SY_language_module5_lesson2.html' }
              ] },
            { id: 'module6',
              name: { en: 'Prepositions and their meanings', fr: 'Prépositions et leurs sens', ar: 'حروف الجر ومعانيها' },
              lessons: [
                { id: 'lesson1', name: { en: 'General rules and applications', fr: 'Règles générales et applications', ar: 'قواعد عامة وتطبيقات' }, link: '/arabic/AH_1SY_language_module6_lesson1.html' },
                { id: 'lesson2', name: { en: 'Applications', fr: 'Applications', ar: 'تطبيقات' }, link: '/arabic/AH_1SY_language_module6_lesson2.html' }
              ] }
          ]
        },
        rhetoric: {
          id: 'catRhetoric', icon: '🎭',
          name: { en: 'Rhetoric', fr: 'Rhétorique', ar: 'البلاغة' },
          modules: [
            { id: 'module1',
              name: { en: 'Communication', fr: 'Communication', ar: 'التخاطب' },
              lessons: [
                { id: 'lesson1', name: { en: 'The communication process', fr: 'Le processus de communication', ar: 'عملية التخاطب وأركانها' }, link: '/arabic/AH_1SY_rhetoric_module1_lesson1.html' },
                { id: 'lesson2', name: { en: 'Applications', fr: 'Applications', ar: 'تطبيقات' }, link: '/arabic/AH_1SY_rhetoric_module1_lesson2.html' }
              ] },
            { id: 'module2',
              name: { en: 'Science of meaning', fr: 'Science du sens', ar: 'علم المعاني' },
              subsections: [
                { id: 'subStatement',
                  name: { en: 'The statement', fr: 'L’énoncé', ar: 'الخبر' },
                  lessons: [
                    { id: 'lesson1', name: { en: 'Types of statement', fr: 'Types d’énoncé', ar: 'أنواع الخبر' }, link: '/arabic/AH_1SY_rhetoric_module2_section1_lesson1.html' },
                    { id: 'lesson2', name: { en: 'Implied meanings', fr: 'Sens implicites', ar: 'المعاني المستفادة' }, link: '/arabic/AH_1SY_rhetoric_module2_section1_lesson2.html' }
                  ] },
                { id: 'subPerformative',
                  name: { en: 'The performative', fr: 'Le performatif', ar: 'الإنشاء' },
                  lessons: [
                    { id: 'lesson1', name: { en: 'Request performative', fr: 'Performatif de requête', ar: 'الإنشاء الطلبي' }, link: '/arabic/AH_1SY_rhetoric_module2_section2_lesson1.html' },
                    { id: 'lesson2', name: { en: 'Non-request performative', fr: 'Performatif non-requête', ar: 'الإنشاء غير الطلبي' }, link: '/arabic/AH_1SY_rhetoric_module2_section2_lesson2.html' }
                  ] }
              ] },
            { id: 'module3',
              name: { en: 'Science of eloquence', fr: 'Science de l’éloquence', ar: 'علم البيان' },
              subsections: [
                { id: 'subSimile',
                  name: { en: 'Simile', fr: 'Comparaison', ar: 'التشبيه' },
                  lessons: [
                    { id: 'lesson1', name: { en: 'Pillars of simile', fr: 'Piliers de la comparaison', ar: 'أركان التشبيه' }, link: '/arabic/AH_1SY_rhetoric_module3_section1_lesson1.html' },
                    { id: 'lesson2', name: { en: 'Types of simile', fr: 'Types de comparaison', ar: 'أنواع التشبيه' }, link: '/arabic/AH_1SY_rhetoric_module3_section1_lesson2.html' }
                  ] },
                { id: 'subMetaphor',
                  name: { en: 'Metaphor', fr: 'Métaphore', ar: 'الاستعارة' },
                  lessons: [
                    { id: 'lesson1', name: { en: 'Pillars of metaphor', fr: 'Piliers de la métaphore', ar: 'أركان الاستعارة' }, link: '/arabic/AH_1SY_rhetoric_module3_section2_lesson1.html' },
                    { id: 'lesson2', name: { en: 'Types of metaphor', fr: 'Types de métaphore', ar: 'أنواع الاستعارة' }, link: '/arabic/AH_1SY_rhetoric_module3_section2_lesson2.html' }
                  ] },
                { id: 'subMetonymy',
                  name: { en: 'Metonymy', fr: 'Métonymie', ar: 'الكناية' },
                  lessons: [
                    { id: 'lesson1', name: TXT(1), link: '/arabic/AH_1SY_rhetoric_module3_section3_lesson1.html' },
                    { id: 'lesson2', name: TXT(2), link: '/arabic/AH_1SY_rhetoric_module3_section3_lesson2.html' }
                  ] }
              ] }
          ]
        },
        production: {
          id: 'catProduction', icon: '✍️',
          name: { en: 'Production', fr: 'Production', ar: 'الإنتاج' },
          modules: [
            { id: 'module1',
              name: { en: 'Essay writing', fr: 'Rédaction d’un essai', ar: 'إنتاج المقال' },
              lessons: [
                { id: 'lesson1', name: TXT(1), link: '/arabic/AH_1SY_writing_module1_section1_lesson1.html' },
                { id: 'lesson2', name: TXT(2), link: '/arabic/AH_1SY_writing_module1_section1_lesson2.html' }
              ] },
            { id: 'module2',
              name: { en: 'Literary text analysis', fr: 'Analyse de texte littéraire', ar: 'تحليل النص الأدبي' },
              lessons: [
                { id: 'lesson1', name: TXT(1), link: '/arabic/AH_1SY_writing_module1_section2_lesson1.html' },
                { id: 'lesson2', name: TXT(2), link: '/arabic/AH_1SY_writing_module1_section2_lesson2.html' }
              ] }
          ]
        }
      }
    },
    {
      id: 'y2s', level: 'secondary', icon: '📖',
      name: { en: 'Year 2 · Secondary', fr: '2ᵉ année secondaire', ar: 'السنة الثانية ثانوي' },
      lightModePalette: { accent: '#dc2626', iconBg: '#fdf2f2' },
      darkModePalette:  { accent: '#f87171', iconBg: '#2a1c1c' },
      sections: [
        { id: 'eco',     name: { en: 'Economy', fr: 'Économie', ar: 'اقتصاد' } },
        { id: 'maths',   name: { en: 'Maths', fr: 'Maths', ar: 'رياضيات' } },
        { id: 'sci',     name: { en: 'Sciences', fr: 'Sciences', ar: 'علوم' } },
        { id: 'letters', name: { en: 'Letters', fr: 'Lettres', ar: 'آداب' } }
      ],
      categoriesBySection: {}
    },
    {
      id: 'y3s', level: 'secondary', icon: '📰',
      name: { en: 'Year 3 · Secondary', fr: '3ᵉ année secondaire', ar: 'السنة الثالثة ثانوي' },
      lightModePalette: { accent: '#db2777', iconBg: '#fdf2f7' },
      darkModePalette:  { accent: '#f472b6', iconBg: '#2a1c24' },
      sections: [
        { id: 'eco',     name: { en: 'Economy', fr: 'Économie', ar: 'اقتصاد' } },
        { id: 'maths',   name: { en: 'Maths', fr: 'Maths', ar: 'رياضيات' } },
        { id: 'sci',     name: { en: 'Sciences', fr: 'Sciences', ar: 'علوم' } },
        { id: 'letters', name: { en: 'Letters', fr: 'Lettres', ar: 'آداب' } }
      ],
      // letters section: see the "Year 3 · Letters program" block at the end of this file.
      categoriesBySection: {}
    },
    {
      id: 'y4s', level: 'secondary', icon: '📜',
      name: { en: 'Year 4 · Secondary', fr: '4ᵉ année secondaire', ar: 'السنة الرابعة ثانوي' },
      lightModePalette: { accent: '#ca8a04', iconBg: '#fef9e7' },
      darkModePalette:  { accent: '#fbbf24', iconBg: '#2a2010' },
      sections: [
        { id: 'eco',     name: { en: 'Economy', fr: 'Économie', ar: 'اقتصاد' } },
        { id: 'maths',   name: { en: 'Maths', fr: 'Maths', ar: 'رياضيات' } },
        { id: 'sci',     name: { en: 'Sciences', fr: 'Sciences', ar: 'علوم' } },
        { id: 'letters', name: { en: 'Letters', fr: 'Lettres', ar: 'آداب' } }
      ],
      categoriesBySection: {}
    },

    // ── General education ──────────────────────────────────────
    {
      id: 'general', level: 'general', icon: '🌐',
      name: { en: 'General Education', fr: 'Éducation générale', ar: 'تعليم عام' },
      lightModePalette: { accent: '#475569', iconBg: '#f3f4f6' },
      darkModePalette:  { accent: '#94a3b8', iconBg: '#1f2937' },
      categories: {}
    }
  ]
};


// ═══════════════════════════════════════════════════════════════════════
// Year 3 · Letters (الآداب) program — the real syllabus.
//   Structure: category → module (محور) → [subsection (قسم)] → lesson.
//   link: null  → a link is generated automatically (secLit naming, see end of this block);
//   the lesson generator then creates its "Coming soon" page.
// ═══════════════════════════════════════════════════════════════════════
(function year3Letters() {
  const y = window.CURRICULUM.years.find((x) => x.id === 'y3s');
  if (!y) return;
  const ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع'];
  const N = (ar, en, fr) => ({ ar, en: en || ar, fr: fr || en || ar });
  const text   = (i) => N(`النص ${ORD[i - 1]}`, `Text ${i}`, `Texte ${i}`);
  const lesson = (i) => N(`الدرس ${ORD[i - 1]}`, `Lesson ${i}`, `Leçon ${i}`);
  // n lessons, all "coming soon"; kind = text | lesson
  const soon = (n, kind) => Array.from({ length: n }, (_, k) => ({ id: `lesson${k + 1}`, name: (kind === 'text' ? text : lesson)(k + 1), link: null }));
  const L = (i, name, link) => ({ id: `lesson${i}`, name, link });
  const mod = (id, name, lessons) => ({ id, name, lessons });
  const modSub = (id, name, subs) => ({ id, name, subsections: subs.map(([sid, sname, lessons]) => ({ id: sid, name: sname, lessons })) });

  const literature = {
    id: 'catLiterature', icon: '📖', name: N('الأدب', 'Literature', 'Littérature'),
    modules: [
      mod('module1', N('الشعر العربي في الأندلس بداية من القرن الرابع الهجري', 'Arabic poetry in Al-Andalus (from the 4th century AH)', 'Poésie arabe en Andalousie (dès le IVe siècle H.)'), soon(3, 'text')),
      mod('module2', N('من أشكال القصّ العربيّ القديم — المقامة', 'Forms of classical Arabic narrative — the Maqama', 'Formes du récit arabe ancien — la maqâma'), soon(3, 'text')),
      mod('module3', N('من مظاهر الحداثة في الشعر العربيّ الحديث', 'Aspects of modernity in modern Arabic poetry', 'Aspects de la modernité dans la poésie arabe moderne'), [
        L(1, text(1), null), L(2, text(2), null), L(3, text(3), null)]),
      modSub('module4', N('المسرحية', 'The play', 'Le théâtre'), [
        ['section1', N('"السّلطان الحائر" لتوفيق الحكيم', '"The Perplexed Sultan" — Tawfiq al-Hakim', '« Le sultan perplexe » — Tawfiq al-Hakim'), [
          L(1, text(1), null), L(2, text(2), null), L(3, text(3), null)]],
        ['section2', N('"مراد الثّالث" للحبيب بولعراس', '"Murad III" — Habib Boulares', '« Mourad III » — Habib Boulares'), [
          L(1, text(1), null), L(2, text(2), null), L(3, text(3), null)]]]),
      modSub('module5', N('فنّ السّيرة الذاتيّة', 'The art of autobiography', 'L’art de l’autobiographie'), [
        ['section1', N('"شارع الأميرات" لجبرا إبراهيم جبرا', '"Princesses’ Street" — Jabra Ibrahim Jabra', '« La rue des princesses » — Jabra Ibrahim Jabra'), soon(3, 'text')],
        ['section2', N('"الأيّام" ج 3 لطه حسين', '"The Days" vol. 3 — Taha Hussein', '« Les Jours » t. 3 — Taha Hussein'), soon(3, 'text')]])
    ]
  };

  const communication = {
    id: 'catCommunication', icon: '💬', name: N('التواصل', 'Communication', 'Communication'),
    modules: [
      mod('module1', N('من مشاغل الشباب', 'Youth concerns', 'Préoccupations des jeunes'), soon(4, 'lesson')),
      mod('module2', N('التكنولوجيا الحديثة والقيم', 'Modern technology and values', 'Technologie moderne et valeurs'), soon(4, 'lesson')),
      mod('module3', N('الصّورة في عالمنا اليوم', 'The image in today’s world', 'L’image dans notre monde'), soon(4, 'lesson'))
    ]
  };

  const language = {
    id: 'catLanguage', icon: '🔤', name: N('اللغة', 'Language', 'Langue'),
    modules: [
      mod('module1', N('البديع', 'Badi‘ (rhetorical embellishment)', 'Le badî‘'), [
        L(1, N('الجناس', 'Paronomasia (jinās)', 'Jinâs'), null), L(2, N('السّجع', 'Rhymed prose (saj‘)', 'Saj‘'), null),
        L(3, N('الطباق', 'Antithesis (tibāq)', 'Tibâq'), null), L(4, N('المقابلة', 'Contrast (muqābala)', 'Muqâbala'), null)]),
      mod('module2', N('أنماط الجمل', 'Sentence types', 'Types de phrases'), [
        L(1, N('الجملة التقريريّة (إثباتا ونفيا)', 'Declarative sentence (affirmative and negative)', 'La phrase déclarative (affirmative et négative)'), null),
        L(2, N('الجملة الاستفهامية', 'Interrogative sentence', 'La phrase interrogative'), null),
        L(3, N('جملتا الأمر والنّهي', 'Imperative and prohibitive sentences', 'Phrases d’ordre et d’interdiction'), null),
        L(4, N('جملة التعجّب', 'Exclamatory sentence', 'La phrase exclamative'), null)]),
      mod('module3', N('الأشكال النحوية لبعض الوظائف', 'Grammatical forms of certain functions', 'Formes grammaticales de certaines fonctions'), [
        L(1, N('النّعت', 'The adjective (na‘t)', 'L’épithète (na‘t)'), null), L(2, N('الحال', 'The circumstantial (ḥāl)', 'Le circonstanciel (ḥâl)'), null),
        L(3, N('التمييز', 'Specification (tamyīz)', 'Tamyîz'), null), L(4, N('المفعول المطلق', 'Absolute object', 'Complément absolu'), null),
        L(5, N('المفعول لأجله', 'Object of purpose', 'Complément de cause'), null), L(6, N('البدل', 'Apposition (badal)', 'Apposition (badal)'), null)]),
      mod('module4', N('وسائل الرّبط', 'Means of linking', 'Moyens de liaison'), [
        L(1, N('الترابط بين الجمل: طرائق الرّبط ووسائله، الفصل والوصل', 'Linking sentences: methods, means, separation and joining', 'Liaison entre phrases : procédés, moyens, disjonction et jonction'), null),
        L(2, N('الإحالة: الموصول، الإشارة، الضّمير، النّعت', 'Reference: relative, demonstrative, pronoun, adjective', 'Anaphore : relatif, démonstratif, pronom, épithète'), null)])
    ]
  };

  const transliteration = {
    id: 'catTransliteration', icon: '🌍', name: N('التعريب', 'Arabization', 'Arabisation'),
    modules: [
      mod('module1', N('نصوص مختلفة', 'Various texts', 'Textes variés'), [1, 2, 3].map((i) => L(i, text(i), null)))
    ]
  };

  const sub9 = ['التوسّع', 'التّلخيص', 'التّفسير', 'نشاط جامع 1', 'الرّبط بين الأفكار', 'التّعبير عن الرّأي', 'الدّعم والتّحض', 'التّخطيط', 'نشاط جامع 2'];
  const sub5 = ['التّفكيك', 'التّحليل', 'التّأليف', 'التّقويم', 'التّصميم'];
  const axes = (arr) => arr.map((nm, k) => [`axis${k + 1}`, N(`المحور ${ORD[k]}: ${nm}`, `Axis ${k + 1}`, `Axe ${k + 1}`), soon(1, 'lesson')]);
  const production = {
    id: 'catProduction', icon: '✍️', name: N('الإنتاج الكتابيّ', 'Written production', 'Production écrite'),
    modules: [
      modSub('module1', N('التدريب على إنتاج المقال', 'Essay-writing practice', 'Entraînement à la rédaction d’un essai'), axes(sub9)),
      modSub('module2', N('التدريب على تحليل النص الأدبي', 'Literary text analysis practice', 'Entraînement à l’analyse de texte littéraire'), axes(sub5))
    ]
  };

  const reading = {
    id: 'catReading', icon: '📚', name: N('المطالعة', 'Reading', 'Lecture suivie'),
    modules: [
      mod('module1', N('الشّعر', 'Poetry', 'Poésie'), soon(4, 'text')),
      mod('module2', N('الرّواية', 'The novel', 'Le roman'), soon(4, 'text')),
      mod('module3', N('الأقصوصة', 'The short story', 'La nouvelle'), soon(4, 'text')),
      mod('module4', N('المسرحيّة', 'The play', 'Le théâtre'), soon(4, 'text')),
      mod('module5', N('دراسات في الأدب والحضارة', 'Studies in literature and civilization', 'Études de littérature et de civilisation'), soon(4, 'text'))
    ]
  };

  // Every lesson without a published file gets a generated link, so nothing is
  // dead or disabled: the generator builds a "Coming soon" page for it.
  //   path: /arabic/y3s/letters/<catId>/<moduleId>/AH_3SY_secLit_<slug>_module<N>[_section<N>]_lesson<N>.html
  // (All lessons, including the first published ones, use this naming.)
  const SLUG = { catLiterature: 'literature', catCommunication: 'communication', catLanguage: 'language',
                 catTransliteration: 'transliteration', catProduction: 'writing', catReading: 'reading' };
  const num = (id) => (String(id).match(/(\d+)$/) || [])[1];
  [literature, communication, language, transliteration, production, reading].forEach((cat) => {
    cat.modules.forEach((m) => {
      const base = (sub) => `AH_3SY_secLit_${SLUG[cat.id]}_module${num(m.id)}${sub ? `_section${num(sub.id)}` : ''}`;
      const fix = (list, sub) => list.forEach((l) => {
        if (!l.link) l.link = `/arabic/y3s/letters/${cat.id}/${m.id}/${base(sub)}_lesson${num(l.id)}.html`;
      });
      if (m.subsections) m.subsections.forEach((s) => fix(s.lessons, s)); else fix(m.lessons, null);
    });
  });

  y.categoriesBySection = y.categoriesBySection || {};
  y.categoriesBySection.letters = { literature, communication, language, transliteration, production, reading };
})();


// ═══════════════════════════════════════════════════════════════════════
// Placeholder fill — every year (and every section of the secondary years)
// gets the same 5 categories as Year 1, each with 7 modules of 7 lessons.
//   • Real content already written above is never replaced; only the missing
//     categories / modules / lessons are added (marked `placeholder: true`).
//   • Modules that use `subsections` are left untouched.
//   • Lesson files are created by tools/lesson-generator.html (folders + AH_ file names).
// Change the numbers or the category list here; nothing else needs editing.
// ═══════════════════════════════════════════════════════════════════════
(function fillPlaceholders() {
  const MODULES_PER_CATEGORY = 7;
  const LESSONS_PER_MODULE   = 7;
  const YEAR_DIR = { y7b: 'year7' };   // existing Year 7 files live in /arabic/year7/…
  // Path:  /arabic/<yearDir>/[<section>/]<categoryId>/<moduleId>/<file>.html
  // File:  AH_<year>[_<section>]_<category>_module<N>_lesson<N>.html
  //   e.g. AH_1SY_language_module6_lesson2.html
  //        AH_3SY_secLit_language_module3_lesson6.html
  const YEAR_CODE = { y5b: '5BY', y6b: '6BY', y7b: '7BY', y8b: '8BY', y9b: '9BY',
                      y1s: '1SY', y2s: '2SY', y3s: '3SY', y4s: '4SY', general: 'GEN' };
  const SECTION_CODE = { eco: 'secEco', maths: 'secMath', sci: 'secSci', letters: 'secLit' };
  const SLUG = { catLiterature: 'literature', catCommunication: 'communication', catLanguage: 'language',
                 catRhetoric: 'rhetoric', catProduction: 'writing' };

  const CATS = {
    literature:    { id: 'catLiterature',    icon: '📖', name: { en: 'Literature',    fr: 'Littérature',   ar: 'الأدب' } },
    communication: { id: 'catCommunication', icon: '💬', name: { en: 'Communication', fr: 'Communication', ar: 'التواصل' } },
    language:      { id: 'catLanguage',      icon: '🔤', name: { en: 'Language',      fr: 'Langue',        ar: 'اللغة' } },
    rhetoric:      { id: 'catRhetoric',      icon: '🎭', name: { en: 'Rhetoric',      fr: 'Rhétorique',    ar: 'البلاغة' } },
    production:    { id: 'catProduction',    icon: '✍️', name: { en: 'Production',    fr: 'Production',    ar: 'الإنتاج' } }
  };

  // ── RENAME HERE ─────────────────────────────────────────────────────
  // Give a lesson / module its real title. Key = file name without ".html"
  // (lessons) or the file name without "_lessonN" (modules). Any of en / fr / ar
  // may be omitted; missing languages keep the generic name.
  const LESSON_NAMES = {
    // 'AH_1SY_language_module6_lesson2': { en: 'The nominal sentence', fr: 'La phrase nominale', ar: 'الجملة الاسمية' },
  };
  const MODULE_NAMES = {
    // 'AH_1SY_language_module6': { en: 'Syntax review', fr: 'Révision de syntaxe', ar: 'مراجعة النحو' },
  };

  const numbered = (n, en, fr, ar) => ({ en: `${en} ${n}`, fr: `${fr} ${n}`, ar: `${ar} ${n}` });

  function fillCategory(cat, prefix, dir) {
    cat.modules = cat.modules || [];
    for (let m = 1; m <= MODULES_PER_CATEGORY; m++) {
      const mid = `module${m}`;
      let mod = cat.modules.find((x) => x.id === mid);
      if (!mod) {
        mod = { id: mid, name: numbered(m, 'Module', 'Module', 'الوحدة'), lessons: [], placeholder: true };
        cat.modules.push(mod);
      }
      if (mod.subsections) continue;
      mod.lessons = mod.lessons || [];
      for (let l = 1; l <= LESSONS_PER_MODULE; l++) {
        const lid = `lesson${l}`;
        if (mod.lessons.some((x) => x.id === lid)) continue;
        mod.lessons.push({
          id: lid,
          name: numbered(l, 'Lesson', 'Leçon', 'الدرس'),
          link: `${dir}/${cat.id}/${mid}/${prefix}_${SLUG[cat.id] || cat.id}_${mid}_${lid}.html`,
          placeholder: true
        });
      }
    }
  }

  function fillBag(bag, prefix, dir) {
    Object.keys(CATS).forEach((key) => {
      const t = CATS[key];
      const cat = bag[key] || (bag[key] = { id: t.id, icon: t.icon, name: { ...t.name }, modules: [] });
      fillCategory(cat, prefix, dir);
    });
  }

  const baseName = (link) => (link || '').split('/').pop().replace(/\.html$/, '');
  function applyNames(bag) {
    Object.values(bag).forEach((cat) => (cat.modules || []).forEach((mod) => {
      const lessons = mod.lessons || (mod.subsections || []).flatMap((s) => s.lessons || []);
      lessons.forEach((l) => {
        const n = LESSON_NAMES[baseName(l.link)];
        if (n) l.name = { ...l.name, ...n };
      });
      const first = lessons.find((l) => l.link);
      if (first) {
        const m = MODULE_NAMES[baseName(first.link).replace(/_lesson\d+$/, '').replace(/_section\d+$/, '')];
        if (m) mod.name = { ...mod.name, ...m };
      }
    }));
  }

  window.CURRICULUM.years.forEach((y) => {
    const code = `AH_${YEAR_CODE[y.id] || y.id}`;
    const dir  = `/arabic/${YEAR_DIR[y.id] || y.id}`;
    if (y.sections) {
      y.categoriesBySection = y.categoriesBySection || {};
      y.sections.forEach((s) => y.id === 'y3s' && s.id === 'letters' ? null : fillBag(y.categoriesBySection[s.id] || (y.categoriesBySection[s.id] = {}), `${code}_${SECTION_CODE[s.id] || s.id}`, `${dir}/${s.id}`));
    } else {
      fillBag(y.categories || (y.categories = {}), code, dir);
    }
    Object.values(y.categoriesBySection || {}).forEach(applyNames);
    applyNames(y.categories || {});
  });
})();
