export const CLASS_LEVELS = [5, 6, 7, 8, 9, 10, 11, 12];

export const SUBJECTS_BY_BAND = {
  middle: ['Mathematics', 'Science & Environment', 'English', 'History', 'Geography'],
  secondary: ['Mathematics', 'Physical Science', 'Life Science', 'English', 'History', 'Geography'],
  higherSecondary: ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English']
};

export function getSubjectsForClass(classLevel) {
  const num = Number(classLevel);
  if (num <= 8) return SUBJECTS_BY_BAND.middle;
  if (num <= 10) return SUBJECTS_BY_BAND.secondary;
  return SUBJECTS_BY_BAND.higherSecondary;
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

export const MISTAKE_CATEGORY_META = {
  conceptual_misunderstanding: {
    en: 'Conceptual Misunderstanding',
    bn: 'ধারণাগত ভুল বোঝা',
    color: 'bg-red-50 text-red-900 border-red-200',
    chartColor: '#DC2626'
  },
  calculation_error: {
    en: 'Calculation Error',
    bn: 'গণনার ভুল',
    color: 'bg-amber-50 text-amber-900 border-amber-200',
    chartColor: '#D97706'
  },
  formula_confusion: {
    en: 'Formula Confusion',
    bn: 'সূত্রের বিভ্রান্তি',
    color: 'bg-purple-50 text-purple-900 border-purple-200',
    chartColor: '#7C3AED'
  },
  misread_question: {
    en: 'Misread Question',
    bn: 'প্রশ্ন ভুল পড়া',
    color: 'bg-sky-50 text-sky-900 border-sky-200',
    chartColor: '#0284C7'
  },
  repeated_mistake: {
    en: 'Repeated Mistake',
    bn: 'পুনরাবৃত্ত ভুল',
    color: 'bg-rose-100 text-rose-950 border-rose-300',
    chartColor: '#BE123C'
  }
};

export const IMPROVEMENT_STATUS_META = {
  unresolved: {
    en: 'Unresolved',
    bn: 'অমীমাংসিত',
    badgeClass: 'bg-red-50 text-red-800 border-red-200'
  },
  improving: {
    en: 'Improving',
    bn: 'উন্নতি হচ্ছে',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-200'
  },
  mastered: {
    en: 'Mastered',
    bn: 'আয়ত্ত হয়েছে',
    badgeClass: 'bg-mint-100 text-forest-900 border-mint-200'
  }
};

export function pickLocalized(value, lang = 'en') {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value[lang] || value.en || value.bn || '';
}
