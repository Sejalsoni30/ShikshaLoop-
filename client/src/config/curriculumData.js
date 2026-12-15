export function getBoardForClass(classLevel) {
  const num = Number(classLevel);
  if (num >= 5 && num <= 10) return 'WBBSE';
  if (num >= 11 && num <= 12) return 'WBCHSE';
  return 'OTHER';
}

export const CURRICULUM_TOPICS = {
  middle: {
    Mathematics: [
      { topic: 'Fractions & Decimals', label: { en: 'Fractions & Decimals', bn: 'ভগ্নাংশ ও দশমিক' } },
      { topic: 'Ratio & Proportion', label: { en: 'Ratio & Proportion', bn: 'অনুপাত ও সমানুপাত' } },
      {
        topic: 'Algebraic Expressions & Linear Equations',
        label: { en: 'Algebraic Expressions & Linear Equations', bn: 'বীজগাণিতিক রাশি ও সরল সমীকরণ' }
      },
      {
        topic: 'Geometry & Perimeter-Area',
        label: { en: 'Geometry & Perimeter-Area', bn: 'জ্যামিতি, পরিসীমা ও ক্ষেত্রফল' }
      }
    ],
    'Science & Environment': [
      { topic: 'Force, Motion & Simple Machines', label: { en: 'Force, Motion & Simple Machines', bn: 'বল, গতি ও সরল যন্ত্র' } },
      { topic: 'Heat & Temperature', label: { en: 'Heat & Temperature', bn: 'তাপ ও উষ্ণতা' } },
      { topic: 'Cell Structure & Nutrition', label: { en: 'Cell Structure & Nutrition', bn: 'কোষের গঠন ও পুষ্টি' } }
    ],
    English: [
      { topic: 'Tenses & Subject-Verb Agreement', label: { en: 'Tenses & Subject-Verb Agreement', bn: 'কাল (Tense) ও ক্রিয়া-কর্তা সংগতি' } },
      { topic: 'Prepositions & Articles', label: { en: 'Prepositions & Articles', bn: 'পদান্বয়ী অব্যয় ও আর্টিকেল' } }
    ],
    History: [{ topic: 'Ancient & Medieval Bengal', label: { en: 'Ancient & Medieval Bengal', bn: 'প্রাচীন ও মধ্যযুগীয় বাংলা' } }],
    Geography: [{ topic: 'Rivers & Landforms of West Bengal', label: { en: 'Rivers & Landforms of West Bengal', bn: 'পশ্চিমবঙ্গের নদনদী ও ভূপ্রকৃতি' } }]
  },
  secondary: {
    Mathematics: [
      { topic: 'Quadratic Equations', label: { en: 'Quadratic Equations', bn: 'দ্বিঘাত সমীকরণ' } },
      { topic: 'Simple & Compound Interest', label: { en: 'Simple & Compound Interest', bn: 'সরল ও চক্রবৃদ্ধি সুদ' } },
      { topic: 'Trigonometry & Heights', label: { en: 'Trigonometry & Heights', bn: 'ত্রিকোণমিতি ও উচ্চতা-দূরত্ব' } },
      { topic: 'Mensuration (Circle, Cylinder & Sphere)', label: { en: 'Mensuration (Circle, Cylinder & Sphere)', bn: 'পরিমিতি (বৃত্ত, চোঙ ও গোলক)' } }
    ],
    'Physical Science': [
      { topic: "Current Electricity & Ohm's Law", label: { en: "Current Electricity & Ohm's Law", bn: 'চলতড়িৎ ও ওহমের সূত্র' } },
      { topic: 'Light & Refraction', label: { en: 'Light & Refraction', bn: 'আলো ও প্রতিসরণ' } },
      { topic: 'Periodic Table & Chemical Bonding', label: { en: 'Periodic Table & Chemical Bonding', bn: 'পর্যায় সারণি ও রাসায়নিক বন্ধন' } }
    ],
    'Life Science': [
      { topic: 'Control & Coordination in Organisms', label: { en: 'Control & Coordination in Organisms', bn: 'জীবদেহে নিয়ন্ত্রণ ও সমন্বয়' } },
      { topic: 'Cell Division & Heredity', label: { en: 'Cell Division & Heredity', bn: 'কোষ বিভাজন ও বংশগতি' } }
    ],
    English: [{ topic: 'Voice Change & Narration', label: { en: 'Voice Change & Narration', bn: 'বাচ্য পরিবর্তন ও উক্তি পরিবর্তন' } }],
    History: [{ topic: 'Bengal Renaissance & Freedom Movement', label: { en: 'Bengal Renaissance & Freedom Movement', bn: 'বাংলার নবজাগরণ ও স্বাধীনতা সংগ্রাম' } }],
    Geography: [{ topic: 'Exogenetic Processes & Indian Climate', label: { en: 'Exogenetic Processes & Indian Climate', bn: 'বহির্জাত প্রক্রিয়া ও ভারতের জলবায়ু' } }]
  },
  higherSecondary: {
    Mathematics: [
      { topic: 'Differential Calculus & Derivatives', label: { en: 'Differential Calculus & Derivatives', bn: 'অবকলন বা অন্তরকলন' } },
      { topic: 'Matrices & Determinants', label: { en: 'Matrices & Determinants', bn: 'ম্যাট্রিক্স ও নির্ণায়ক' } },
      { topic: 'Probability & Bayes Theorem', label: { en: 'Probability & Bayes Theorem', bn: 'সম্ভাবনা তত্ত্ব ও বেইজের উপপাদ্য' } }
    ],
    Physics: [
      { topic: 'Electrostatics & Gauss Law', label: { en: 'Electrostatics & Gauss Law', bn: 'স্থির তড়িৎ ও গাউসের সূত্র' } },
      { topic: 'Kinematics & Laws of Motion', label: { en: 'Kinematics & Laws of Motion', bn: 'স্মৃতিবিজ্ঞান ও গতিসূত্র' } }
    ],
    Chemistry: [
      { topic: 'Chemical Kinetics & Equilibrium', label: { en: 'Chemical Kinetics & Equilibrium', bn: 'রাসায়নিক গতিবিদ্যা ও সাম্যাবস্থা' } },
      { topic: 'Organic Reactions & Isomerism', label: { en: 'Organic Reactions & Isomerism', bn: 'জৈব বিক্রিয়া ও সমাবয়বতা' } }
    ],
    Biology: [{ topic: 'Molecular Basis of Inheritance', label: { en: 'Molecular Basis of Inheritance', bn: 'বংশগতির আণবিক ভিত্তি' } }],
    English: [{ topic: 'Synthesis & Transformation of Sentences', label: { en: 'Synthesis & Transformation of Sentences', bn: 'বাক্য রূপান্তর ও সংযোজন' } }]
  }
};

export function getCurriculumForClass(classLevel, subjectLabels) {
  const num = Number(classLevel);
  const band = num <= 8 ? CURRICULUM_TOPICS.middle : num <= 10 ? CURRICULUM_TOPICS.secondary : CURRICULUM_TOPICS.higherSecondary;
  return {
    classLevel: num,
    board: getBoardForClass(num),
    subjects: Object.entries(band).map(([key, topics]) => ({
      key,
      label: subjectLabels?.[key] || { en: key, bn: key },
      topics
    }))
  };
}

export const CURATED_LESSONS = [
  {
    id: 'lesson_quad_discriminant',
    subject: 'Mathematics',
    topic: 'Quadratic Equations',
    conceptTag: 'quadratics-discriminant',
    classLevel: 10,
    title: {
      en: 'Understanding the Discriminant (b² - 4ac)',
      bn: 'দ্বিঘাত সমীকরণের নিরূপক (b² - 4ac) বোঝা'
    },
    summary: {
      en: 'Learn how the sign inside b² - 4ac determines real, equal, or imaginary roots—and avoid the classic sign flip trap.',
      bn: 'b² - 4ac-এর চিহ্ন কীভাবে দ্বিঘাত সমীকরণের বীজের প্রকৃতি নির্ধারণ করে তা শেখো এবং চিহ্ন বদলের ভুল এড়িয়ে চলো।'
    },
    contentBlocks: [
      {
        heading: { en: 'Standard Form First', bn: 'প্রথমে আদর্শ আকারে সাজাও' },
        body: {
          en: 'Always write the quadratic equation as ax² + bx + c = 0 before identifying a, b, and c with their signs.',
          bn: 'a, b এবং c-এর মান নেওয়ার আগে সমীকরণটিকে সর্বদা ax² + bx + c = 0 আকারে চিহ্নসহ সাজিয়ে নাও।'
        },
        example: {
          en: 'For 2x² - 4x + 3 = 0: a = 2, b = -4, c = 3. Discriminant D = (-4)² - 4(2)(3) = 16 - 24 = -8.',
          bn: '2x² - 4x + 3 = 0 সমীকরণে a = 2, b = -4, c = 3। নিরূপক D = (-4)² - 4(2)(3) = 16 - 24 = -8।'
        },
        commonPitfall: {
          en: 'Students often forget the minus in -4ac when b is negative, or compute (-4)² as -16 instead of +16.',
          bn: 'অনেকেই -4ac-এর বিয়োগ চিহ্ন ভুলে +4ac করে ফেলে, অথবা (-4)²-কে +16 এর বদলে -16 লিখে ফেলে।'
        }
      }
    ],
    keyFormulas: [
      {
        label: 'Discriminant',
        expression: 'D = b² - 4ac',
        note: {
          en: 'D > 0: two distinct real roots; D = 0: equal real roots; D < 0: no real roots.',
          bn: 'D > 0: দুটি অসমান বাস্তব বীজ; D = 0: দুটি সমান বাস্তব বীজ; D < 0: কোনো বাস্তব বীজ নেই।'
        }
      }
    ],
    estimatedMinutes: 8,
    difficulty: 'easy',
    orderIndex: 1
  },
  {
    id: 'lesson_ohms_law',
    subject: 'Physical Science',
    topic: "Current Electricity & Ohm's Law",
    conceptTag: 'ohms-law-v-ir',
    classLevel: 10,
    title: {
      en: "Ohm's Law & Series vs Parallel Resistance",
      bn: 'ওহমের সূত্র ও শ্রেণি বনাম সমান্তরাল সমবায় রোধ'
    },
    summary: {
      en: 'Connect potential difference (V), current (I), and resistance (R) accurately with matching SI units.',
      bn: 'বিভব প্রভেদ (V), তড়িৎপ্রবাহ মাত্রা (I) এবং রোধ (R)-এর সঠিক সম্পর্ক ও SI একক ব্যবহার শেখো।'
    },
    contentBlocks: [
      {
        heading: { en: 'Never Invert V = I × R', bn: 'V = I × R সূত্রটি উল্টে ফেলবে না' },
        body: {
          en: 'At constant temperature, potential difference V across a conductor is directly proportional to current I: V = I · R, so I = V / R.',
          bn: 'স্থির উষ্ণতায় পরিবাহীর দুই প্রান্তের বিভব প্রভেদ V প্রবাহমাত্রা I-এর সমানুপাতিক: V = I · R, অর্থাৎ I = V / R।'
        },
        example: {
          en: 'If V = 12 V and R = 4 Ω, then I = 12 / 4 = 3 A.',
          bn: 'যদি V = 12 V এবং R = 4 Ω হয়, তবে I = 12 / 4 = 3 A।'
        },
        commonPitfall: {
          en: 'Multiplying V × R instead of dividing V / R when finding current.',
          bn: 'প্রবাহমাত্রা বের করার সময় V / R-এর বদলে V × R গুণ করে ফেলা।'
        }
      }
    ],
    keyFormulas: [
      {
        label: "Ohm's Law",
        expression: 'V = I × R',
        note: { en: 'V in Volts, I in Amperes, R in Ohms (Ω).', bn: 'V ভোল্টে, I অ্যাম্পিয়ারে এবং R ওহম (Ω) এককে।' }
      }
    ],
    estimatedMinutes: 7,
    difficulty: 'easy',
    orderIndex: 2
  },
  {
    id: 'lesson_simple_interest',
    subject: 'Mathematics',
    topic: 'Simple & Compound Interest',
    conceptTag: 'simple-interest-rate-time',
    classLevel: 10,
    title: { en: 'Simple Interest & Time Conversion', bn: 'সরল সুদ ও সময়ের একক পরিবর্তন' },
    summary: {
      en: 'Master I = (P × r × t) / 100 and converting months into years before substituting.',
      bn: 'I = (P × r × t) / 100 সূত্র প্রয়োগ এবং মাসকে বছরে রূপান্তর করার কৌশল শেখো।'
    },
    contentBlocks: [
      {
        heading: { en: 'Check Time Units', bn: 'সময়ের একক যাচাই করো' },
        body: {
          en: 'Annual interest rate requires time t in years. Divide months by 12.',
          bn: 'বার্ষিক সুদের হারের সাথে সময় t সবসময় বছরে বসাতে হবে। মাস থাকলে ১২ দিয়ে ভাগ করো।'
        },
        example: {
          en: 'P = ₹1000, r = 10% p.a., t = 6 months (0.5 yr) → I = (1000 × 10 × 0.5)/100 = ₹50.',
          bn: 'P = ₹1000, r = 10%, t = 6 মাস (0.5 বছর) → I = ₹50।'
        },
        commonPitfall: {
          en: 'Plugging t = 6 directly as years instead of 6/12 = 0.5 year.',
          bn: '৬ মাসকে ০.৫ বছর না ধরে সরাসরি t = 6 বসিয়ে ফেলা।'
        }
      }
    ],
    keyFormulas: [
      {
        label: 'Simple Interest',
        expression: 'I = (P × r × t) / 100',
        note: { en: 'Total Amount A = P + I.', bn: 'সবৃদ্ধিমূল A = P + I।' }
      }
    ],
    estimatedMinutes: 6,
    difficulty: 'easy',
    orderIndex: 3
  },
  {
    id: 'lesson_plant_hormones',
    subject: 'Life Science',
    topic: 'Control & Coordination in Organisms',
    conceptTag: 'plant-hormones-auxin',
    classLevel: 10,
    title: { en: 'Plant Hormones & Phototropism', bn: 'উদ্ভিদ হরমোন ও ফটোট্রপিক চলন' },
    summary: {
      en: 'Understand how Auxin, Gibberellin, and Cytokinin regulate plant growth and tropic movements.',
      bn: 'অক্সিন, জিব্বেরেলিন ও সাইটোকাইনিন কীভাবে উদ্ভিদের বৃদ্ধি ও চলন নিয়ন্ত্রণ করে।'
    },
    contentBlocks: [
      {
        heading: { en: 'Role of Auxin', bn: 'অক্সিনের ভূমিকা' },
        body: {
          en: 'Auxin accumulates on the shaded side of a stem, stimulating cell elongation there so the shoot bends toward light.',
          bn: 'অক্সিন কাণ্ডের ছায়াবৃত অংশে সঞ্চিত হয়ে কোষের দৈর্ঘ্য বৃদ্ধি করে, ফলে কাণ্ড আলোর দিকে বেঁকে যায়।'
        },
        example: {
          en: 'Coleoptile tip bending toward window sunlight demonstrates positive phototropism driven by Auxin.',
          bn: 'জানালার আলোর দিকে চারাগাছের অগ্রভাগ বেঁকে যাওয়া অক্সিনের প্রভাবে ধনাত্মক ফটোট্রপিক চলন।'
        },
        commonPitfall: {
          en: 'Confusing Auxin (growth promoter) with Abscisic Acid (growth inhibitor).',
          bn: 'বৃদ্ধি সহায়ক অক্সিনের সাথে বৃদ্ধি প্রতিরোধক অ্যাবসিসিক অ্যাসিডকে গুলিয়ে ফেলা।'
        }
      }
    ],
    keyFormulas: [],
    estimatedMinutes: 7,
    difficulty: 'easy',
    orderIndex: 4
  }
];

export const CURATED_QUESTIONS = [
  {
    id: 'curated_q_01',
    subject: 'Mathematics',
    topic: 'Quadratic Equations',
    conceptTag: 'quadratics-discriminant',
    classLevel: 10,
    difficulty: 'easy',
    type: 'mcq',
    prompt: {
      en: 'What is the discriminant (b² - 4ac) of the quadratic equation 2x² - 4x + 3 = 0?',
      bn: '2x² - 4x + 3 = 0 দ্বিঘাত সমীকরণের নিরূপক (b² - 4ac)-এর মান কত?'
    },
    options: [
      { id: 'A', text: { en: '-8', bn: '-8' } },
      { id: 'B', text: { en: '40', bn: '40' } },
      { id: 'C', text: { en: '-40', bn: '-40' } },
      { id: 'D', text: { en: '8', bn: '8' } }
    ],
    correctAnswer: { en: 'A', bn: 'A' },
    rubric: { keywords: ['-8'], keyConcepts: ['discriminant', 'b^2 - 4ac'] },
    explanation: {
      en: 'Here a = 2, b = -4, c = 3. So b² - 4ac = (-4)² - 4(2)(3) = 16 - 24 = -8.',
      bn: 'এখানে a = 2, b = -4, c = 3। তাই b² - 4ac = (-4)² - 4(2)(3) = 16 - 24 = -8।'
    },
    commonMisconceptions: [
      {
        wrongAnswerPattern: 'B',
        category: 'formula_confusion',
        explanation: {
          en: 'You computed b² + 4ac (16 + 24 = 40) instead of b² - 4ac.',
          bn: 'তুমি b² - 4ac-এর বদলে b² + 4ac (16 + 24 = 40) হিসাব করেছ।'
        }
      },
      {
        wrongAnswerPattern: 'C',
        category: 'calculation_error',
        explanation: {
          en: 'Remember (-4)² equals +16, not -16.',
          bn: 'মনে রাখো (-4)²-এর মান +16 হয়, -16 নয়।'
        }
      }
    ],
    source: 'curated',
    isActive: true
  },
  {
    id: 'curated_q_02',
    subject: 'Mathematics',
    topic: 'Quadratic Equations',
    conceptTag: 'quadratics-discriminant',
    classLevel: 10,
    difficulty: 'medium',
    type: 'mcq',
    prompt: {
      en: 'For what value of k does x² - 6x + k = 0 have equal real roots?',
      bn: 'k-এর কোন মানের জন্য x² - 6x + k = 0 সমীকরণের দুটি সমান বাস্তব বীজ থাকবে?'
    },
    options: [
      { id: 'A', text: { en: '6', bn: '6' } },
      { id: 'B', text: { en: '9', bn: '9' } },
      { id: 'C', text: { en: '-9', bn: '-9' } },
      { id: 'D', text: { en: '12', bn: '12' } }
    ],
    correctAnswer: { en: 'B', bn: 'B' },
    rubric: { keywords: ['9'], keyConcepts: ['equal roots', 'discriminant equals zero'] },
    explanation: {
      en: 'For equal roots, b² - 4ac = 0 → (-6)² - 4(1)(k) = 0 → 36 = 4k → k = 9.',
      bn: 'সমান বীজের শর্ত: b² - 4ac = 0 → (-6)² - 4(1)(k) = 0 → 4k = 36 → k = 9।'
    },
    commonMisconceptions: [
      {
        wrongAnswerPattern: 'C',
        category: 'calculation_error',
        explanation: {
          en: 'Check the sign when transposing 36 - 4k = 0: 4k = 36 gives +9, not -9.',
          bn: 'পক্ষান্তরের সময় চিহ্ন দেখো: 36 - 4k = 0 থেকে k = +9 হয়, -9 নয়।'
        }
      }
    ],
    source: 'curated',
    isActive: true
  },
  {
    id: 'curated_q_03',
    subject: 'Mathematics',
    topic: 'Quadratic Equations',
    conceptTag: 'quadratics-roots-sum-product',
    classLevel: 10,
    difficulty: 'medium',
    type: 'mcq',
    prompt: {
      en: 'If α and β are the roots of 3x² - 9x + 6 = 0, what is the value of α + β?',
      bn: '3x² - 9x + 6 = 0 সমীকরণের বীজদ্বয় α ও β হলে, α + β-এর মান কত?'
    },
    options: [
      { id: 'A', text: { en: '-3', bn: '-3' } },
      { id: 'B', text: { en: '2', bn: '2' } },
      { id: 'C', text: { en: '3', bn: '3' } },
      { id: 'D', text: { en: '9', bn: '9' } }
    ],
    correctAnswer: { en: 'C', bn: 'C' },
    rubric: { keywords: ['3'], keyConcepts: ['-b/a'] },
    explanation: {
      en: 'Sum of roots α + β = -b/a = -(-9)/3 = 3.',
      bn: 'বীজদ্বয়ের সমষ্টি α + β = -b/a = -(-9)/3 = 3।'
    },
    commonMisconceptions: [
      {
        wrongAnswerPattern: 'A',
        category: 'formula_confusion',
        explanation: {
          en: 'Sum of roots is -b/a, not b/a; since b = -9, -(-9)/3 = +3.',
          bn: 'বীজের সমষ্টি -b/a, শুধু b/a নয়; তাই -(-9)/3 = +3 হবে।'
        }
      }
    ],
    source: 'curated',
    isActive: true
  },
  {
    id: 'curated_q_04',
    subject: 'Mathematics',
    topic: 'Quadratic Equations',
    conceptTag: 'quadratics-discriminant',
    classLevel: 10,
    difficulty: 'hard',
    type: 'short_answer',
    prompt: {
      en: 'State the condition on b² - 4ac when a quadratic equation ax² + bx + c = 0 has NO real roots.',
      bn: 'ax² + bx + c = 0 দ্বিঘাত সমীকরণের কোনো বাস্তব বীজ না থাকলে b² - 4ac-এর শর্তটি কী?'
    },
    options: [],
    correctAnswer: { en: 'b^2 - 4ac < 0 (discriminant is negative)', bn: 'b² - 4ac < 0 (নিরূপক ঋণাত্মক)' },
    rubric: {
      keywords: ['< 0', 'less than 0', 'less than zero', 'negative', 'ঋণাত্মক'],
      keyConcepts: ['< 0', 'negative', 'less than zero']
    },
    explanation: {
      en: 'A quadratic equation has no real roots when the discriminant D = b² - 4ac < 0.',
      bn: 'যখন নিরূপক b² - 4ac < 0 (অর্থাৎ ঋণাত্মক) হয়, তখন কোনো বাস্তব বীজ থাকে না।'
    },
    commonMisconceptions: [],
    source: 'curated',
    isActive: true
  },
  {
    id: 'curated_q_05',
    subject: 'Mathematics',
    topic: 'Simple & Compound Interest',
    conceptTag: 'simple-interest-rate-time',
    classLevel: 10,
    difficulty: 'easy',
    type: 'mcq',
    prompt: {
      en: 'Find the simple interest on ₹2,000 for 6 months at 10% per annum.',
      bn: 'বার্ষিক ১০% সরল সুদের হারে ২,০০০ টাকার ৬ মাসের সুদ কত?'
    },
    options: [
      { id: 'A', text: { en: '₹1,200', bn: '₹১,২০০' } },
      { id: 'B', text: { en: '₹100', bn: '₹১০০' } },
      { id: 'C', text: { en: '₹200', bn: '₹২০০' } },
      { id: 'D', text: { en: '₹50', bn: '₹৫০' } }
    ],
    correctAnswer: { en: 'B', bn: 'B' },
    rubric: { keywords: ['100'], keyConcepts: ['half year', '6/12'] },
    explanation: {
      en: '6 months = 6/12 = 0.5 year. I = (2000 × 10 × 0.5) / 100 = ₹100.',
      bn: '৬ মাস = ৬/১২ = ০.৫ বছর। সুদ I = (2000 × 10 × 0.5) / 100 = ₹100।'
    },
    commonMisconceptions: [
      {
        wrongAnswerPattern: 'A',
        category: 'misread_question',
        explanation: {
          en: 'Notice the time is 6 months (0.5 year), not 6 years!',
          bn: 'লক্ষ্য করো সময় ৬ মাস (০.৫ বছর), ৬ বছর নয়!'
        }
      }
    ],
    source: 'curated',
    isActive: true
  },
  {
    id: 'curated_q_06',
    subject: 'Mathematics',
    topic: 'Simple & Compound Interest',
    conceptTag: 'compound-interest-formula',
    classLevel: 10,
    difficulty: 'medium',
    type: 'mcq',
    prompt: {
      en: 'What is the total amount on ₹1,000 at 10% p.a. compound interest for 2 years?',
      bn: 'বার্ষিক ১০% চক্রবৃদ্ধি সুদে ১,০০০ টাকার ২ বছরের সবৃদ্ধিমূল কত?'
    },
    options: [
      { id: 'A', text: { en: '₹1,200', bn: '₹১,২০০' } },
      { id: 'B', text: { en: '₹1,210', bn: '₹১,২১০' } },
      { id: 'C', text: { en: '₹1,100', bn: '₹১,১০০' } },
      { id: 'D', text: { en: '₹1,220', bn: '₹১,২২০' } }
    ],
    correctAnswer: { en: 'B', bn: 'B' },
    rubric: { keywords: ['1210'], keyConcepts: ['P(1 + r/100)^n'] },
    explanation: {
      en: 'A = 1000 × (1 + 10/100)² = 1000 × 1.21 = ₹1,210.',
      bn: 'A = 1000 × (1 + 10/100)² = 1000 × 1.21 = ₹1,210।'
    },
    commonMisconceptions: [
      {
        wrongAnswerPattern: 'A',
        category: 'formula_confusion',
        explanation: {
          en: '₹1,200 is Simple Interest amount. Compound interest earns interest on year-1 interest too.',
          bn: '₹১,২০০ হলো সরল সুদের হিসাব। চক্রবৃদ্ধিতে প্রথম বছরের সুদের ওপরও সুদ যোগ হয়।'
        }
      }
    ],
    source: 'curated',
    isActive: true
  },
  {
    id: 'curated_q_07',
    subject: 'Physical Science',
    topic: "Current Electricity & Ohm's Law",
    conceptTag: 'ohms-law-v-ir',
    classLevel: 10,
    difficulty: 'easy',
    type: 'mcq',
    prompt: {
      en: 'A 12 V battery is connected across a 4 Ω resistor. What is the electric current flowing through it?',
      bn: 'একটি ৪ Ω রোধের দুই প্রান্তে ১২ V বিভব প্রভেদ প্রয়োগ করলে তড়িৎপ্রবাহ মাত্রা কত হবে?'
    },
    options: [
      { id: 'A', text: { en: '48 A', bn: '48 A' } },
      { id: 'B', text: { en: '3 A', bn: '3 A' } },
      { id: 'C', text: { en: '0.33 A', bn: '0.33 A' } },
      { id: 'D', text: { en: '8 A', bn: '8 A' } }
    ],
    correctAnswer: { en: 'B', bn: 'B' },
    rubric: { keywords: ['3'], keyConcepts: ['I = V / R'] },
    explanation: {
      en: "By Ohm's law, V = I × R, so I = V / R = 12 / 4 = 3 A.",
      bn: 'ওহমের সূত্র অনুযায়ী V = I × R, তাই I = V / R = 12 / 4 = 3 A।'
    },
    commonMisconceptions: [
      {
        wrongAnswerPattern: 'A',
        category: 'formula_confusion',
        explanation: {
          en: 'You multiplied V × R instead of dividing I = V / R.',
          bn: 'তুমি I = V / R ভাগ করার বদলে V × R গুণ করে ফেলেছ।'
        }
      }
    ],
    source: 'curated',
    isActive: true
  },
  {
    id: 'curated_q_08',
    subject: 'Physical Science',
    topic: "Current Electricity & Ohm's Law",
    conceptTag: 'series-parallel-resistance',
    classLevel: 10,
    difficulty: 'medium',
    type: 'mcq',
    prompt: {
      en: 'Two 6 Ω resistors are connected in PARALLEL. Which of the following is NOT equal to their equivalent resistance?',
      bn: 'দুটি ৬ Ω রোধকে সমান্তরাল সমবায়ে যুক্ত করা হলো। নিচের কোনটি তাদের তুল্য রোধের সমান নয়?'
    },
    options: [
      { id: 'A', text: { en: '3 Ω', bn: '3 Ω' } },
      { id: 'B', text: { en: '12 Ω', bn: '12 Ω' } },
      { id: 'C', text: { en: '6/2 Ω', bn: '6/2 Ω' } },
      { id: 'D', text: { en: '3.0 Ω', bn: '3.0 Ω' } }
    ],
    correctAnswer: { en: 'B', bn: 'B' },
    rubric: { keywords: ['12'], keyConcepts: ['parallel equivalent resistance'] },
    explanation: {
      en: 'In parallel, 1/Rp = 1/6 + 1/6 = 2/6, so Rp = 3 Ω. 12 Ω is the series sum, so B is NOT equal.',
      bn: 'সমান্তরাল সমবায়ে Rp = 3 Ω। ১২ Ω হলো শ্রেণি সমবায়ের মান, তাই B সঠিক নয়।'
    },
    commonMisconceptions: [
      {
        wrongAnswerPattern: 'A',
        category: 'misread_question',
        explanation: {
          en: 'Notice the question asked which option is NOT equal to the equivalent resistance!',
          bn: 'প্রশ্নে জানতে চাওয়া হয়েছে কোনটি তুল্য রোধের সমান নয়!'
        }
      }
    ],
    source: 'curated',
    isActive: true
  },
  {
    id: 'curated_q_09',
    subject: 'Physical Science',
    topic: "Current Electricity & Ohm's Law",
    conceptTag: 'ohms-law-v-ir',
    classLevel: 10,
    difficulty: 'medium',
    type: 'short_answer',
    prompt: {
      en: 'Calculate the potential difference (in Volts) across a 5 Ω conductor carrying 2.5 A current.',
      bn: '৫ Ω রোধের পরিবাহীর মধ্য দিয়ে ২.৫ A তড়িৎ প্রবাহিত হলে দুই প্রান্তের বিভব প্রভেদ (ভোল্টে) কত?'
    },
    options: [],
    correctAnswer: { en: '12.5 V', bn: '12.5 V' },
    rubric: { keywords: ['12.5'], keyConcepts: ['12.5'], numericTolerance: 0.02 },
    explanation: {
      en: 'Using V = I × R = 2.5 × 5 = 12.5 V.',
      bn: 'V = I × R = 2.5 × 5 = 12.5 ভোল্ট।'
    },
    commonMisconceptions: [],
    source: 'curated',
    isActive: true
  },
  {
    id: 'curated_q_10',
    subject: 'Life Science',
    topic: 'Control & Coordination in Organisms',
    conceptTag: 'plant-hormones-auxin',
    classLevel: 10,
    difficulty: 'easy',
    type: 'mcq',
    prompt: {
      en: 'Which plant hormone is primarily responsible for phototropism (bending of shoots toward light)?',
      bn: 'উদ্ভিদের আলোকবর্তী চলনের (ফটোট্রপিজম) জন্য প্রধানত কোন হরমোন দায়ী?'
    },
    options: [
      { id: 'A', text: { en: 'Auxin', bn: 'অক্সিন' } },
      { id: 'B', text: { en: 'Abscisic Acid', bn: 'অ্যাবসিসিক অ্যাসিড' } },
      { id: 'C', text: { en: 'Ethylene', bn: 'ইথিলিন' } },
      { id: 'D', text: { en: 'Insulin', bn: 'ইনসুলিন' } }
    ],
    correctAnswer: { en: 'A', bn: 'A' },
    rubric: { keywords: ['auxin'], keyConcepts: ['auxin'] },
    explanation: {
      en: 'Auxin promotes cell elongation on the shaded side of the stem, causing curvature toward light.',
      bn: 'অক্সিন কাণ্ডের ছায়াচ্ছন্ন দিকের কোষের বৃদ্ধি ঘটিয়ে আলোর দিকে বাঁকতে সাহায্য করে।'
    },
    commonMisconceptions: [],
    source: 'curated',
    isActive: true
  },
  {
    id: 'curated_q_11',
    subject: 'Mathematics',
    topic: 'Algebraic Expressions & Linear Equations',
    conceptTag: 'linear-eq-transposition',
    classLevel: 8,
    difficulty: 'easy',
    type: 'mcq',
    prompt: {
      en: 'Solve for x: 3x - 7 = 14',
      bn: 'সমাধান করো: 3x - 7 = 14'
    },
    options: [
      { id: 'A', text: { en: 'x = 7', bn: 'x = 7' } },
      { id: 'B', text: { en: 'x = 2.33', bn: 'x = 2.33' } },
      { id: 'C', text: { en: 'x = -7', bn: 'x = -7' } },
      { id: 'D', text: { en: 'x = 21', bn: 'x = 21' } }
    ],
    correctAnswer: { en: 'A', bn: 'A' },
    rubric: { keywords: ['7'], keyConcepts: ['transposition'] },
    explanation: {
      en: 'Add 7 to both sides: 3x = 21, then divide by 3: x = 7.',
      bn: 'উভয় দিকে ৭ যোগ করে পাই 3x = 21, অতএব x = 21/3 = 7।'
    },
    commonMisconceptions: [
      {
        wrongAnswerPattern: 'B',
        category: 'conceptual_misunderstanding',
        explanation: {
          en: 'When transposing -7 to the right side, its sign flips to +7 (14 + 7 = 21).',
          bn: '-7 ডানদিকে নিয়ে গেলে চিহ্ন বদলে +7 হয় (14 + 7 = 21)।'
        }
      }
    ],
    source: 'curated',
    isActive: true
  },
  {
    id: 'curated_q_12',
    subject: 'Mathematics',
    topic: 'Differential Calculus & Derivatives',
    conceptTag: 'derivative-chain-rule',
    classLevel: 12,
    difficulty: 'medium',
    type: 'mcq',
    prompt: {
      en: 'Find d/dx of sin(3x).',
      bn: 'sin(3x)-এর অন্তরকলজ d/dx নির্ণয় করো।'
    },
    options: [
      { id: 'A', text: { en: 'cos(3x)', bn: 'cos(3x)' } },
      { id: 'B', text: { en: '3cos(3x)', bn: '3cos(3x)' } },
      { id: 'C', text: { en: '-3cos(3x)', bn: '-3cos(3x)' } },
      { id: 'D', text: { en: '3sin(3x)', bn: '3sin(3x)' } }
    ],
    correctAnswer: { en: 'B', bn: 'B' },
    rubric: { keywords: ['3cos(3x)'], keyConcepts: ['chain rule'] },
    explanation: {
      en: 'By chain rule: d/dx[sin(3x)] = cos(3x) · d/dx(3x) = 3cos(3x).',
      bn: 'চেইন রুল অনুযায়ী d/dx[sin(3x)] = cos(3x) · 3 = 3cos(3x)।'
    },
    commonMisconceptions: [
      {
        wrongAnswerPattern: 'A',
        category: 'formula_confusion',
        explanation: {
          en: 'Do not forget to multiply by the inner derivative d/dx(3x) = 3!',
          bn: 'ভেতরের অংশ 3x-এর অন্তরকলজ ৩ দিয়ে গুণ করতে ভুলো না!'
        }
      }
    ],
    source: 'curated',
    isActive: true
  }
];
