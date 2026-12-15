/**
 * West Bengal School Curriculum Taxonomy (Classes 5-12)
 * Aligned with WBBSE (Classes 5-10) and WBCHSE (Classes 11-12).
 */

export function getBoardForClass(classLevel) {
  if (classLevel >= 5 && classLevel <= 10) return 'WBBSE';
  if (classLevel >= 11 && classLevel <= 12) return 'WBCHSE';
  return 'OTHER';
}

export const SUBJECT_LABELS = {
  Mathematics: { en: 'Mathematics', bn: 'গণিত' },
  'Science & Environment': { en: 'Science & Environment', bn: 'পরিবেশ ও বিজ্ঞান' },
  'Physical Science': { en: 'Physical Science', bn: 'ভৌত বিজ্ঞান' },
  'Life Science': { en: 'Life Science', bn: 'জীবন বিজ্ঞান' },
  Physics: { en: 'Physics', bn: 'পদার্থবিদ্যা' },
  Chemistry: { en: 'Chemistry', bn: 'রসায়ন' },
  Biology: { en: 'Biology', bn: 'জীববিদ্যা' },
  English: { en: 'English', bn: 'ইংরেজি' },
  History: { en: 'History', bn: 'ইতিহাস' },
  Geography: { en: 'Geography', bn: 'ভূগোল' }
};

export const CURRICULUM_BY_BAND = {
  // Classes 5 - 8 (Upper Primary / Middle - WBBSE)
  middle: {
    subjects: ['Mathematics', 'Science & Environment', 'English', 'History', 'Geography'],
    topicsBySubject: {
      Mathematics: [
        {
          topic: 'Fractions & Decimals',
          label: { en: 'Fractions & Decimals', bn: 'ভগ্নাংশ ও দশমিক' },
          concepts: ['fraction-addition-lcm', 'decimal-place-value']
        },
        {
          topic: 'Ratio & Proportion',
          label: { en: 'Ratio & Proportion', bn: 'অনুপাত ও সমানুপাত' },
          concepts: ['ratio-simplification', 'unitary-method']
        },
        {
          topic: 'Algebraic Expressions & Linear Equations',
          label: { en: 'Algebraic Expressions & Linear Equations', bn: 'বীজগাণিতিক রাশি ও সরল সমীকরণ' },
          concepts: ['linear-eq-transposition', 'algebraic-like-terms']
        },
        {
          topic: 'Geometry & Perimeter-Area',
          label: { en: 'Geometry & Perimeter-Area', bn: 'জ্যামিতি, পরিসীমা ও ক্ষেত্রফল' },
          concepts: ['perimeter-vs-area', 'triangle-angle-sum']
        }
      ],
      'Science & Environment': [
        {
          topic: 'Force, Motion & Simple Machines',
          label: { en: 'Force, Motion & Simple Machines', bn: 'বল, গতি ও সরল যন্ত্র' },
          concepts: ['speed-distance-time', 'lever-mechanical-advantage']
        },
        {
          topic: 'Heat & Temperature',
          label: { en: 'Heat & Temperature', bn: 'তাপ ও উষ্ণতা' },
          concepts: ['celsius-fahrenheit-conversion', 'heat-transfer-modes']
        },
        {
          topic: 'Cell Structure & Nutrition',
          label: { en: 'Cell Structure & Nutrition', bn: 'কোষের গঠন ও পুষ্টি' },
          concepts: ['photosynthesis-inputs', 'plant-vs-animal-cell']
        }
      ],
      English: [
        {
          topic: 'Tenses & Subject-Verb Agreement',
          label: { en: 'Tenses & Subject-Verb Agreement', bn: 'কাল (Tense) ও ক্রিয়া-কর্তা সংগতি' },
          concepts: ['subject-verb-singular-plural', 'past-perfect-usage']
        },
        {
          topic: 'Prepositions & Articles',
          label: { en: 'Prepositions & Articles', bn: 'পদান্বয়ী অব্যয় ও আর্টিকেল' },
          concepts: ['articles-sound-rule', 'preposition-time-place']
        }
      ],
      History: [
        {
          topic: 'Ancient & Medieval Bengal',
          label: { en: 'Ancient & Medieval Bengal', bn: 'প্রাচীন ও মধ্যযুগীয় বাংলা' },
          concepts: ['pala-sena-dynasty', 'bengal-sultanate-timeline']
        }
      ],
      Geography: [
        {
          topic: 'Rivers & Landforms of West Bengal',
          label: { en: 'Rivers & Landforms of West Bengal', bn: 'পশ্চিমবঙ্গের নদনদী ও ভূপ্রকৃতি' },
          concepts: ['ganga-bhagirathi-hooghly', 'sundarbans-delta-climate']
        }
      ]
    }
  },
  // Classes 9 - 10 (Secondary / Madhyamik - WBBSE)
  secondary: {
    subjects: ['Mathematics', 'Physical Science', 'Life Science', 'English', 'History', 'Geography'],
    topicsBySubject: {
      Mathematics: [
        {
          topic: 'Quadratic Equations',
          label: { en: 'Quadratic Equations', bn: 'দ্বিঘাত সমীকরণ' },
          concepts: ['quadratics-discriminant', 'quadratics-roots-sum-product']
        },
        {
          topic: 'Simple & Compound Interest',
          label: { en: 'Simple & Compound Interest', bn: 'সরল ও চক্রবৃদ্ধি সুদ' },
          concepts: ['simple-interest-rate-time', 'compound-interest-formula']
        },
        {
          topic: 'Trigonometry & Heights',
          label: { en: 'Trigonometry & Heights', bn: 'ত্রিকোণমিতি ও উচ্চতা-দূরত্ব' },
          concepts: ['trig-standard-angles', 'trig-angle-of-elevation']
        },
        {
          topic: 'Mensuration (Circle, Cylinder & Sphere)',
          label: { en: 'Mensuration (Circle, Cylinder & Sphere)', bn: 'পরিমিতি (বৃত্ত, চোঙ ও গোলক)' },
          concepts: ['circle-area-circumference', 'cylinder-curved-surface-area']
        }
      ],
      'Physical Science': [
        {
          topic: 'Current Electricity & Ohm\'s Law',
          label: { en: "Current Electricity & Ohm's Law", bn: 'চলতড়িৎ ও ওহমের সূত্র' },
          concepts: ['ohms-law-v-ir', 'series-parallel-resistance']
        },
        {
          topic: 'Light & Refraction',
          label: { en: 'Light & Refraction', bn: 'আলো ও প্রতিসরণ' },
          concepts: ['concave-mirror-focal-length', 'snells-law-refraction']
        },
        {
          topic: 'Periodic Table & Chemical Bonding',
          label: { en: 'Periodic Table & Chemical Bonding', bn: 'পর্যায় সারণি ও রাসায়নিক বন্ধন' },
          concepts: ['ionic-vs-covalent-bond', 'periodic-valency-trend']
        }
      ],
      'Life Science': [
        {
          topic: 'Control & Coordination in Organisms',
          label: { en: 'Control & Coordination in Organisms', bn: 'জীবদেহে নিয়ন্ত্রণ ও সমন্বয়' },
          concepts: ['plant-hormones-auxin', 'reflex-arc-pathway']
        },
        {
          topic: 'Cell Division & Heredity',
          label: { en: 'Cell Division & Heredity', bn: 'কোষ বিভাজন ও বংশগতি' },
          concepts: ['mitosis-vs-meiosis', 'mendel-monohybrid-ratio']
        }
      ],
      English: [
        {
          topic: 'Voice Change & Narration',
          label: { en: 'Voice Change & Narration', bn: 'বাচ্য পরিবর্তন ও উক্তি পরিবর্তন' },
          concepts: ['active-passive-tense', 'direct-indirect-reporting']
        }
      ],
      History: [
        {
          topic: 'Bengal Renaissance & Freedom Movement',
          label: { en: 'Bengal Renaissance & Freedom Movement', bn: 'বাংলার নবজাগরণ ও স্বাধীনতা সংগ্রাম' },
          concepts: ['rammohan-vidyasagar-reforms', 'swadeshi-movement-1905']
        }
      ],
      Geography: [
        {
          topic: 'Exogenetic Processes & Indian Climate',
          label: { en: 'Exogenetic Processes & Indian Climate', bn: 'বহির্জাত প্রক্রিয়া ও ভারতের জলবায়ু' },
          concepts: ['river-erosion-deposition', 'monsoon-mechanism-india']
        }
      ]
    }
  },
  // Classes 11 - 12 (Higher Secondary / Uchcha Madhyamik - WBCHSE)
  higherSecondary: {
    subjects: ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English'],
    topicsBySubject: {
      Mathematics: [
        {
          topic: 'Differential Calculus & Derivatives',
          label: { en: 'Differential Calculus & Derivatives', bn: 'অবকলন বা অন্তরকলন' },
          concepts: ['derivative-chain-rule', 'maxima-minima-second-derivative']
        },
        {
          topic: 'Matrices & Determinants',
          label: { en: 'Matrices & Determinants', bn: 'ম্যাট্রিক্স ও নির্ণায়ক' },
          concepts: ['matrix-multiplication-order', 'determinant-singular-matrix']
        },
        {
          topic: 'Probability & Bayes Theorem',
          label: { en: 'Probability & Bayes Theorem', bn: 'সম্ভাবনা তত্ত্ব ও বেইজের উপপাদ্য' },
          concepts: ['conditional-probability', 'independent-events-rule']
        }
      ],
      Physics: [
        {
          topic: 'Electrostatics & Gauss Law',
          label: { en: 'Electrostatics & Gauss Law', bn: 'স্থির তড়িৎ ও গাউসের সূত্র' },
          concepts: ['coulombs-law-inverse-square', 'capacitors-series-parallel']
        },
        {
          topic: 'Kinematics & Laws of Motion',
          label: { en: 'Kinematics & Laws of Motion', bn: 'স্মৃতিবিজ্ঞান ও গতিসূত্র' },
          concepts: ['projectile-range-angle', 'newtons-second-law-f-ma']
        }
      ],
      Chemistry: [
        {
          topic: 'Chemical Kinetics & Equilibrium',
          label: { en: 'Chemical Kinetics & Equilibrium', bn: 'রাসায়নিক গতিবিদ্যা ও সাম্যাবস্থা' },
          concepts: ['first-order-half-life', 'le-chateliers-principle']
        },
        {
          topic: 'Organic Reactions & Isomerism',
          label: { en: 'Organic Reactions & Isomerism', bn: 'জৈব বিক্রিয়া ও সমাবয়বতা' },
          concepts: ['sn1-vs-sn2-mechanism', 'iupac-functional-priority']
        }
      ],
      Biology: [
        {
          topic: 'Molecular Basis of Inheritance',
          label: { en: 'Molecular Basis of Inheritance', bn: 'বংশগতির আণবিক ভিত্তি' },
          concepts: ['dna-replication-semiconservative', 'transcription-codon-pairing']
        }
      ],
      English: [
        {
          topic: 'Synthesis & Transformation of Sentences',
          label: { en: 'Synthesis & Transformation of Sentences', bn: 'বাক্য রূপান্তর ও সংযোজন' },
          concepts: ['simple-complex-compound', 'clause-identification']
        }
      ]
    }
  }
};

export function getCurriculumBand(classLevel) {
  if (classLevel <= 8) return CURRICULUM_BY_BAND.middle;
  if (classLevel <= 10) return CURRICULUM_BY_BAND.secondary;
  return CURRICULUM_BY_BAND.higherSecondary;
}

export function getCurriculumForClass(classLevel) {
  const band = getCurriculumBand(classLevel);
  return {
    classLevel,
    board: getBoardForClass(classLevel),
    subjects: band.subjects.map((subject) => ({
      key: subject,
      label: SUBJECT_LABELS[subject] || { en: subject, bn: subject },
      topics: band.topicsBySubject[subject] || []
    }))
  };
}
