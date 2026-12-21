// Human-voiced recordings used under open licenses / public domain.
// Every source was checked against its creator's own upload or site:
//   - CC0 1.0 / Public Domain Dedication: no attribution required (we credit anyway)
//   - Public Domain Mark / old CC Public Domain Dedication: public domain
// Audio is only loudness-normalized, lightly trimmed and re-encoded to MP3.
// No words are changed; no music is added.

export const OPEN_CC0 = {
  name: 'CC0 1.0',
  short: 'CC0',
  url: 'https://creativecommons.org/publicdomain/zero/1.0/',
};

export const OPEN_PD = {
  name: 'Public Domain',
  short: 'PD',
  url: 'https://creativecommons.org/licenses/publicdomain/',
};

export const OPEN_SOURCES = [
  /* ----------------------------- NSDR ----------------------------- */
  {
    id: 'open-yoga-nidra-chakras',
    pillar: 'nsdr',
    order: 1,
    title: 'Yoga Nidra: Walk Through the Chakras',
    shortTitle: 'Yoga Nidra',
    tag: 'Deep rest',
    narrator: 'Amy Carr Hilton',
    hook: 'A traditional yoga nidra journey through the body and its energy centres — the original non-sleep deep rest.',
    description:
      'Amy Carr Hilton guides a full-length yoga nidra: settling into stillness, rotating awareness through the body, and travelling through the chakras with gentle imagery. Yoga nidra is the classic practice behind the modern term NSDR.',
    when: 'Best when you have half an hour and somewhere quiet to lie down.',
    license: {
      ...OPEN_CC0,
      author: 'Amy Carr Hilton',
      sourceName: 'Internet Archive',
      sourceUrl: 'https://archive.org/details/YogaNidra-WalkThruTheChakras',
      modifications: 'Loudness-normalized, leading and trailing silence trimmed, re-encoded as MP3.',
    },
    downloadUrl: 'https://archive.org/download/YogaNidra-WalkThruTheChakras/YogaNidra.ogg',
    ext: 'ogg',
    trim: true,
  },
  {
    id: 'open-learn-to-relax-2',
    pillar: 'nsdr',
    order: 2,
    title: 'Learn to Relax: Body & Mind',
    shortTitle: 'Learn to Relax',
    tag: 'Deep relaxation',
    narrator: 'Gordon Rosenberg',
    hook: 'Two unhurried exercises for softening the body and quieting the mind.',
    description:
      'Gordon Rosenberg, a long-time relaxation teacher, reads two exercises from his guidebook Learn to Relax over gentle music. He begins by teaching you to listen to your body, then guides you in letting go of the constant stream of thought.',
    when: 'Best in the evening, or after a long day.',
    license: {
      ...OPEN_CC0,
      author: 'Gordon Rosenberg (music: Larry Reitz)',
      sourceName: 'Internet Archive',
      sourceUrl: 'https://archive.org/details/LearnToRelaxAudiobook-Part2',
      modifications: 'Loudness-normalized, leading and trailing silence trimmed, re-encoded as MP3.',
    },
    downloadUrl: 'https://archive.org/download/LearnToRelaxAudiobook-Part2/LearnToRelaxEpisode02_SW_mono.mp3',
    ext: 'mp3',
    trim: true,
  },

  /* --------------------------- MEDITATION -------------------------- */
  {
    id: 'open-doggo-3-min-reset',
    pillar: 'meditation',
    order: 1,
    title: '3-Minute Reset',
    shortTitle: '3-Minute Reset',
    tag: 'Quick reset',
    narrator: 'Hello Doggo',
    hook: 'A short pause you can take anywhere, sitting or standing, eyes open or closed.',
    description:
      'Feel your feet, lengthen your exhale, name what is here, and choose the next small step. A complete reset in the time it takes to boil the kettle.',
    when: 'Best between tasks, or whenever you need to start again.',
    license: {
      ...OPEN_CC0,
      author: 'Hello Doggo',
      sourceName: 'Hello Doggo · The Garden',
      sourceUrl: 'https://hellodoggo.ai/garden/',
      modifications: 'Loudness-normalized and re-encoded as MP3.',
    },
    source: { type: 'hellodoggo', file: '3-Minute Reset - Hello Doggo.mp3' },
    trim: false,
  },
  {
    id: 'open-yonten-mindfulness',
    pillar: 'meditation',
    order: 2,
    title: 'Mindfulness of the Breath',
    shortTitle: 'Mindfulness of the Breath',
    tag: 'Breath',
    narrator: 'Ven. Lozang Yonten',
    hook: 'A calm, secular breath meditation with a short introduction and closing.',
    description:
      'Ven. Lozang Yonten guides a traditional mindfulness-of-breath practice in plain, modern language, without religious jargon. The recording is quiet and unhurried, with a short introduction and a closing bell.',
    when: 'Best when you want to sit for a little longer.',
    license: {
      ...OPEN_CC0,
      author: 'Venerable Lozang Yonten',
      sourceName: 'Internet Archive',
      sourceUrl: 'https://archive.org/details/5MinuteMindfulnessMeditation-WithShortIntroAndConclusion',
      modifications: 'Loudness-normalized, leading and trailing silence trimmed, re-encoded as MP3.',
    },
    downloadUrl:
      'https://archive.org/download/5MinuteMindfulnessMeditation-WithShortIntroAndConclusion/5MinuteBeginnersMindfulnessOnTheBreathMeditation-WithShortIntro_relaxationAndConclusion.ogg',
    ext: 'ogg',
    trim: true,
  },
  {
    id: 'open-doggo-loving-kindness',
    pillar: 'meditation',
    order: 3,
    title: 'Loving Kindness',
    shortTitle: 'Loving Kindness',
    tag: 'Heart',
    narrator: 'Hello Doggo',
    hook: 'Simple wishes of kindness, offered first to yourself and then outward.',
    description:
      'A warm, unhurried loving-kindness practice. Quietly repeat a few simple phrases, beginning with yourself and widening the circle from there. Nothing needs to be forced.',
    when: 'Best on a heavy day, or before time with people you find challenging.',
    license: {
      ...OPEN_CC0,
      author: 'Hello Doggo',
      sourceName: 'Hello Doggo · The Garden',
      sourceUrl: 'https://hellodoggo.ai/garden/',
      modifications: 'Loudness-normalized and re-encoded as MP3.',
    },
    source: { type: 'hellodoggo', file: 'Loving Kindness - Hello Doggo.mp3' },
    trim: false,
  },
  {
    id: 'open-doggo-sleep-meditation',
    pillar: 'meditation',
    order: 4,
    title: 'Sleep Meditation',
    shortTitle: 'Sleep Meditation',
    tag: 'Sleep',
    narrator: 'Hello Doggo',
    hook: 'A gentle practice for making a little room for sleep.',
    description:
      'Lie down in bed, let the pillow take the weight of your head, and follow a slow breathing and body-softening practice. If you drift off before the end, that is exactly the point.',
    when: 'Best in bed, with the lights low or off.',
    license: {
      ...OPEN_CC0,
      author: 'Hello Doggo',
      sourceName: 'Hello Doggo · The Garden',
      sourceUrl: 'https://hellodoggo.ai/garden/',
      modifications: 'Loudness-normalized and re-encoded as MP3.',
    },
    source: { type: 'hellodoggo', file: 'Sleep Meditation - Hello Doggo.mp3' },
    trim: false,
  },
  {
    id: 'open-doggo-walking-meditation',
    pillar: 'meditation',
    order: 5,
    title: 'Walking Meditation',
    shortTitle: 'Walking Meditation',
    tag: 'In motion',
    narrator: 'Hello Doggo',
    hook: 'A slow walk along a short path, with your eyes open and your attention easy.',
    description:
      'Find a safe path of ten or fifteen steps — a hallway, a room, a garden path, or a quiet stretch of ground. Keep your eyes open, let your gaze rest a few steps ahead, and let each step bring you back.',
    when: 'Best when sitting still feels too small.',
    license: {
      ...OPEN_CC0,
      author: 'Hello Doggo',
      sourceName: 'Hello Doggo · The Garden',
      sourceUrl: 'https://hellodoggo.ai/garden/',
      modifications: 'Loudness-normalized and re-encoded as MP3.',
    },
    source: { type: 'hellodoggo', file: 'Walking Meditation - Hello Doggo.mp3' },
    trim: false,
  },
  {
    id: 'open-doggo-golden-light-qigong',
    pillar: 'meditation',
    order: 6,
    title: 'Golden Light Qigong',
    shortTitle: 'Golden Light Qigong',
    tag: 'Movement',
    narrator: 'Hello Doggo',
    hook: 'A gentle standing practice of slow movements and golden light.',
    description:
      'A few slow, flowing movements with the image of golden light, done standing or from the front edge of a chair. Move gently and never past the point of comfort.',
    when: 'Best when you have been sitting for too long.',
    license: {
      ...OPEN_CC0,
      author: 'Hello Doggo',
      sourceName: 'Hello Doggo · The Garden',
      sourceUrl: 'https://hellodoggo.ai/garden/',
      modifications: 'Loudness-normalized and re-encoded as MP3.',
    },
    source: { type: 'hellodoggo', file: 'Golden Light Qigong - Hello Doggo.mp3' },
    trim: false,
  },
  {
    id: 'open-doggo-poem-barter',
    pillar: 'meditation',
    order: 7,
    title: 'Poem Meditation: Barter',
    shortTitle: 'Poem Meditation',
    tag: 'Poetry',
    narrator: 'Hello Doggo',
    hook: 'Sara Teasdale’s “Barter”, read slowly, then a few quiet minutes to notice what is already here.',
    description:
      'A poem, read slowly, becomes a meditation. Hello Doggo reads Sara Teasdale’s “Barter” and opens a gentle reflection on the things that make a life — and what it would mean to notice them now.',
    when: 'Best with a cup of something warm.',
    license: {
      ...OPEN_CC0,
      author: 'Hello Doggo (poem: Sara Teasdale, public domain)',
      sourceName: 'Hello Doggo · The Garden',
      sourceUrl: 'https://hellodoggo.ai/garden/',
      modifications: 'Loudness-normalized and re-encoded as MP3.',
    },
    source: { type: 'hellodoggo', file: 'Poem Meditation - Barter - Hello Doggo.mp3' },
    trim: false,
  },

  /* ---------------------------- HYPNOSIS --------------------------- */
  {
    id: 'open-hypnosis-for-stress',
    pillar: 'hypnosis',
    order: 5,
    title: 'Hypnosis for Stress',
    shortTitle: 'Hypnosis for Stress',
    tag: 'Classic',
    narrator: 'Rachael Towne',
    hook: 'A traditional hypnosis session for deep relaxation and stress relief.',
    description:
      'Rachael Towne guides a classic eye-fixation induction, progressive relaxation from head to toe, and suggestions for calm, then counts you gently back to full alertness. A piece of classic hypnosis history, released to the public domain by its creator.',
    when: 'Best when you can sit or lie somewhere quiet for twenty minutes.',
    license: {
      ...OPEN_PD,
      author: 'Rachael Towne',
      sourceName: 'Internet Archive',
      sourceUrl: 'https://archive.org/details/HypnosisForStress18MinutesLong',
      modifications: 'Loudness-normalized, leading and trailing silence trimmed, re-encoded as MP3.',
    },
    downloadUrl: 'https://archive.org/download/HypnosisForStress18MinutesLong/Med1_stress.mp3',
    ext: 'mp3',
    trim: true,
    note: 'Classic eye-fixation induction — not the Spiegel eye-roll method.',
  },
];

export const HELLO_DOGGO_ZIP =
  'https://media.hellodoggo.ai/downloads/Hello%20Doggo%20-%20Meditation%20Collection-f12cfd4866a0492b.zip';
