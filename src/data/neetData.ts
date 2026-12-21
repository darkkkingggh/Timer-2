export type SubjectKey = 'physics' | 'chemistry' | 'botany' | 'zoology';
export type SubjectName = 'Physics' | 'Chemistry' | 'Botany' | 'Zoology';
export type StudySubject = SubjectName | 'Mixed';
export type TestType = 'Part Test' | 'RBT' | 'AITS' | 'Full Test' | 'Custom';
export type PriorityLevel = 'low' | 'medium' | 'high';

export interface SubjectDefinition {
  key: SubjectKey;
  name: SubjectName;
  shortName: string;
  color: string;
  books: string[];
  chapters: string[];
}

export interface ScheduledTest {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  testType: TestType;
  isCustom?: boolean;
}

export interface ThemePalette {
  id: string;
  name: string;
  accent: string;
  rgb: string;
  secondary: string;
  tier: 'starter' | 'classic_pack' | 'premium';
  shopItemId?: string;
}

export type ShopCategory = 'title' | 'badge' | 'theme' | 'powerup' | 'audio';

export interface ShopItem {
  id: string;
  name: string;
  displayLabel?: string;
  desc: string;
  price: number;
  category: ShopCategory;
  iconName: string;
  swatch: string;
  consumable?: boolean;
  isNew?: boolean;
}

/**
 * NEET UG 2027 exam date: May 2, 2027, 2:00 PM IST (+05:30)
 */
export const NEET_2027_EXAM_ISO = '2027-05-02T14:00:00+05:30';
export const NEET_2027_EXAM_TIMESTAMP = Date.parse(NEET_2027_EXAM_ISO);

export const SUBJECTS: Record<SubjectKey, SubjectDefinition> = {
  physics: {
    key: 'physics',
    name: 'Physics',
    shortName: 'PHY',
    color: '#F87171',
    books: ['Module', 'RACE', 'NCR', 'Extra Edge', 'Errorless', 'BM Sir'],
    chapters: [
      'Mathematical Tools',
      'Vectors',
      'Units & Measurements',
      'Motion in Straight Line',
      'Motion in a Plane',
      'Laws of Motion',
      'Work Energy Power',
      'Centre of Mass',
      'Rotational Motion',
      'Gravitation',
      'Mechanical Props Solids',
      'Mechanical Props Fluids',
      'Thermal Props Matter',
      'Kinetic Theory',
      'Thermodynamics',
      'Oscillations',
      'Waves',
      'Electric Charges & Fields',
      'Electrostatic Potential',
      'Current Electricity',
      'Moving Charges & Mag',
      'Magnetism & Matter',
      'EM Induction',
      'Alternating Current',
      'EM Waves',
      'Ray Optics',
      'Wave Optics',
      'Dual Nature',
      'Atoms',
      'Nuclei',
    ],
  },
  chemistry: {
    key: 'chemistry',
    name: 'Chemistry',
    shortName: 'CHEM',
    color: '#2DD4BF',
    books: ['Module', 'RACE', 'NCR', 'Extra Edge'],
    chapters: [
      'Basic Concepts',
      'Structure of Atom',
      'Redox Reactions',
      'Solutions',
      'Thermodynamics',
      'Chemical Equilibrium',
      'Ionic Equilibrium',
      'Electrochemistry',
      'Chemical Kinetics',
      'Periodic Table',
      'Chemical Bonding',
      'IUPAC Nomenclature',
      'Isomerism',
      'GOC',
      'Hydrocarbons',
      'Haloalkanes & Haloarenes',
      'Alcohols Ethers Phenols',
      'Aldehydes Ketones Carboxylic Acids',
      'Amines',
      'Biomolecules',
      'Purification & Analysis',
      'Coordination Compounds',
      'p-Block Elements',
      'd & f Block Elements',
    ],
  },
  botany: {
    key: 'botany',
    name: 'Botany',
    shortName: 'BOT',
    color: '#38BDF8',
    books: ['Module', 'RACE', 'NCR', 'Extra Edge', 'MTG'],
    chapters: [
      'The Living World',
      'Biological Classification',
      'Plant Kingdom',
      'Morphology Flowering Plants',
      'Anatomy Flowering Plants',
      'Cell - Unit of Life',
      'Cell Cycle & Division',
      'Photosynthesis',
      'Respiration in Plants',
      'Plant Growth & Development',
      'Sexual Reproduction Plants',
      'Biotech Principles',
      'Biotech Applications',
    ],
  },
  zoology: {
    key: 'zoology',
    name: 'Zoology',
    shortName: 'ZOO',
    color: '#4ADE80',
    books: ['Module', 'RACE', 'NCR', 'Extra Edge', 'MTG'],
    chapters: [
      'Structural Org Animals',
      'Animal Kingdom',
      'Breathing & Gas Exchange',
      'Body Fluids & Circulation',
      'Excretory Products',
      'Locomotion & Movement',
      'Neural Control',
      'Chemical Coordination',
      'Human Reproduction',
      'Reproductive Health',
      'Human Health & Diseases',
      'Molecular Basis Inheritance',
      'Principles of Inheritance',
      'Organisms & Population',
      'Ecosystem',
      'Evolution',
    ],
  },
};

export const SUBJECT_LIST: SubjectDefinition[] = [
  SUBJECTS.physics,
  SUBJECTS.chemistry,
  SUBJECTS.botany,
  SUBJECTS.zoology,
];

export const SUBJECT_COLORS: Record<StudySubject, string> = {
  Physics: '#F87171',
  Chemistry: '#2DD4BF',
  Botany: '#38BDF8',
  Zoology: '#4ADE80',
  Mixed: '#A78BFA',
};

export const DEFAULT_TESTS: ScheduledTest[] = [
  { id: 't1', date: '2026-07-19', name: 'NEET-1', testType: 'Part Test' },
  { id: 't2', date: '2026-08-02', name: 'NEET-2', testType: 'Part Test' },
  { id: 't3', date: '2026-08-16', name: 'Rank Booster-1', testType: 'RBT' },
  { id: 't4', date: '2026-08-30', name: 'NEET-3', testType: 'Part Test' },
  { id: 't5', date: '2026-09-13', name: 'NEET-4', testType: 'Part Test' },
  { id: 't6', date: '2026-09-27', name: 'Rank Booster-2', testType: 'RBT' },
  { id: 't7', date: '2026-10-04', name: 'AITS-1', testType: 'AITS' },
  { id: 't8', date: '2026-10-18', name: 'NEET-5', testType: 'Part Test' },
  { id: 't9', date: '2026-11-01', name: 'AITS-2', testType: 'AITS' },
  { id: 't10', date: '2026-11-22', name: 'NEET-6', testType: 'Part Test' },
  { id: 't11', date: '2026-12-06', name: 'Rank Booster-3', testType: 'RBT' },
  { id: 't12', date: '2026-12-13', name: 'AITS-3', testType: 'AITS' },
  { id: 't13', date: '2026-12-27', name: 'NEET-7', testType: 'Part Test' },
  { id: 't14', date: '2027-01-10', name: 'NEET-8', testType: 'Part Test' },
  { id: 't15', date: '2027-01-17', name: 'AITS-4', testType: 'AITS' },
  { id: 't16', date: '2027-01-31', name: 'Rank Booster-4', testType: 'RBT' },
  { id: 't17', date: '2027-02-14', name: 'NEET-9', testType: 'Part Test' },
  { id: 't18', date: '2027-02-21', name: 'AITS-5', testType: 'AITS' },
  { id: 't19', date: '2027-02-28', name: 'NEET-10', testType: 'Part Test' },
  { id: 't20', date: '2027-03-07', name: 'Rank Booster-5', testType: 'RBT' },
  { id: 't21', date: '2027-03-14', name: 'AITS-6', testType: 'AITS' },
  { id: 't22', date: '2027-03-21', name: 'AITS-7', testType: 'AITS' },
  { id: 't23', date: '2027-03-28', name: 'AITS-8', testType: 'AITS' },
  { id: 't24', date: '2027-04-04', name: 'AITS-9', testType: 'Full Test' },
  { id: 't25', date: '2027-04-11', name: 'AITS-10', testType: 'Full Test' },
  { id: 't26', date: '2027-04-14', name: 'AITS-11', testType: 'Full Test' },
  { id: 't27', date: '2027-04-18', name: 'AITS-12', testType: 'Full Test' },
  { id: 't28', date: '2027-04-21', name: 'AITS-13', testType: 'Full Test' },
  { id: 't29', date: '2027-04-25', name: 'AITS-14', testType: 'Full Test' },
  { id: 't30', date: '2027-04-28', name: 'AITS-15', testType: 'Full Test' },
];

export const THEMES: ThemePalette[] = [
  // Starter Palette (8 unlocked by default for rich live shifting out of the box)
  { id: 'aurora', name: 'Aurora Violet', accent: '#7C6CFF', rgb: '124,108,255', secondary: '#A78BFA', tier: 'starter' },
  { id: 'matrix', name: 'Clinical Emerald', accent: '#00D9B5', rgb: '0,217,181', secondary: '#34D399', tier: 'starter' },
  { id: 'arctic', name: 'Arctic Cobalt', accent: '#38BDF8', rgb: '56,189,248', secondary: '#60A5FA', tier: 'starter' },
  { id: 'cerulean', name: 'Glacier Cyan', accent: '#06B6D4', rgb: '6,182,212', secondary: '#67E8F9', tier: 'starter' },
  { id: 'indigo_pulse', name: 'Electric Indigo', accent: '#6366F1', rgb: '99,102,241', secondary: '#818CF8', tier: 'starter' },
  { id: 'coral', name: 'Sunset Coral', accent: '#FB7185', rgb: '251,113,133', secondary: '#FDBA74', tier: 'starter' },
  { id: 'amber_glow', name: 'Warm Honey', accent: '#F59E0B', rgb: '245,158,11', secondary: '#FCD34D', tier: 'starter' },
  { id: 'mint_frost', name: 'Jade Mint', accent: '#10B981', rgb: '16,185,129', secondary: '#6EE7B7', tier: 'starter' },
  // Classic 8-Color Cycle Pack (theme_all)
  { id: 'rose', name: 'Neon Rose', accent: '#FF6388', rgb: '255,99,136', secondary: '#FB7185', tier: 'classic_pack', shopItemId: 'theme_all' },
  { id: 'solar', name: 'Solar Amber', accent: '#F5C43D', rgb: '245,196,61', secondary: '#FBBF24', tier: 'classic_pack', shopItemId: 'theme_all' },
  { id: 'ember', name: 'Ember Orange', accent: '#FF8547', rgb: '255,133,71', secondary: '#FB923C', tier: 'classic_pack', shopItemId: 'theme_all' },
  { id: 'phosphor', name: 'Phosphor Mint', accent: '#7CE86B', rgb: '124,232,107', secondary: '#4ADE80', tier: 'classic_pack', shopItemId: 'theme_all' },
  { id: 'ultraviolet', name: 'Ultraviolet', accent: '#D946EF', rgb: '217,70,239', secondary: '#E879F9', tier: 'classic_pack', shopItemId: 'theme_all' },
  // Premium Palettes (9 individual unlockables)
  { id: 'crimson', name: 'Crimson Clinical', accent: '#F43F5E', rgb: '244,63,94', secondary: '#FB7185', tier: 'premium', shopItemId: 'theme_crimson' },
  { id: 'obsidian_gold', name: 'Obsidian Gold', accent: '#EAB308', rgb: '234,179,8', secondary: '#FDE047', tier: 'premium', shopItemId: 'theme_gold' },
  { id: 'cyber_lime', name: 'Bio Volt', accent: '#A3E635', rgb: '163,230,53', secondary: '#BEF264', tier: 'premium', shopItemId: 'theme_biovolt' },
  { id: 'sakura', name: 'Sakura Dusk', accent: '#F472B6', rgb: '244,114,182', secondary: '#F9A8D4', tier: 'premium', shopItemId: 'theme_sakura' },
  { id: 'sapphire', name: 'Deep Sapphire', accent: '#3B82F6', rgb: '59,130,246', secondary: '#93C5FD', tier: 'premium', shopItemId: 'theme_sapphire' },
  { id: 'amethyst', name: 'Royal Amethyst', accent: '#A855F7', rgb: '168,85,247', secondary: '#D8B4FE', tier: 'premium', shopItemId: 'theme_amethyst' },
  { id: 'copper', name: 'Molten Copper', accent: '#EA580C', rgb: '234,88,12', secondary: '#FDBA74', tier: 'premium', shopItemId: 'theme_copper' },
  { id: 'abyssal', name: 'Abyssal Teal', accent: '#14B8A6', rgb: '20,184,166', secondary: '#5EEAD4', tier: 'premium', shopItemId: 'theme_abyssal' },
  { id: 'pearl', name: 'Titanium Ice', accent: '#E2E8F0', rgb: '226,232,240', secondary: '#94A3B8', tier: 'premium', shopItemId: 'theme_pearl' },
];

export const SHOP_ITEMS: ShopItem[] = [
  // Equippable Titles
  {
    id: 'title_warrior',
    name: 'Title: NEET Warrior',
    displayLabel: 'NEET Warrior',
    desc: 'Equippable profile title shown on your Home Command Deck and sidebar.',
    price: 250,
    category: 'title',
    iconName: 'shield',
    swatch: '#F87171',
  },
  {
    id: 'title_scholar',
    name: 'Title: Top Scholar',
    displayLabel: 'Top Scholar',
    desc: 'Equippable academic distinction displayed across your workspace.',
    price: 500,
    category: 'title',
    iconName: 'graduation',
    swatch: '#2DD4BF',
  },
  {
    id: 'title_air',
    name: 'Title: AIR Contender',
    displayLabel: 'AIR Contender',
    desc: 'Mark your push toward a top All-India Rank in NEET 2027.',
    price: 850,
    category: 'title',
    iconName: 'trophy',
    swatch: '#38BDF8',
    isNew: true,
  },
  {
    id: 'title_aiims',
    name: 'Title: AIIMS Bound',
    displayLabel: 'AIIMS Bound',
    desc: 'Prestige title reserved for relentless daily toppers.',
    price: 1400,
    category: 'title',
    iconName: 'stethoscope',
    swatch: '#F43F5E',
    isNew: true,
  },
  {
    id: 'title_legend',
    name: 'Title: NEET Legend',
    displayLabel: 'NEET Legend',
    desc: 'The ultimate prestige title for your Command Deck.',
    price: 1800,
    category: 'title',
    iconName: 'crown',
    swatch: '#F5C43D',
  },
  // Equippable Badges
  {
    id: 'badge_streak7',
    name: 'Badge: 7-Day Flame',
    displayLabel: '7-Day Flame',
    desc: 'Equippable consistency badge pinned beside your rank.',
    price: 300,
    category: 'badge',
    iconName: 'flame',
    swatch: '#FF8547',
  },
  {
    id: 'badge_ncert',
    name: 'Badge: NCERT Master',
    displayLabel: 'NCERT Master',
    desc: 'Showcase complete line-by-line NCERT mastery.',
    price: 450,
    category: 'badge',
    iconName: 'book',
    swatch: '#4ADE80',
    isNew: true,
  },
  {
    id: 'badge_mock650',
    name: 'Badge: 650+ Club',
    displayLabel: '650+ Club',
    desc: 'Badge for aspirants aiming at 650+ in Full Tests.',
    price: 650,
    category: 'badge',
    iconName: 'target',
    swatch: '#7C6CFF',
    isNew: true,
  },
  {
    id: 'badge_100h',
    name: 'Badge: 100 Hour Club',
    displayLabel: '100h Focus',
    desc: 'Century of deep study focus unlocked.',
    price: 900,
    category: 'badge',
    iconName: 'medal',
    swatch: '#EAB308',
  },
  // Themes & Visuals
  {
    id: 'theme_all',
    name: 'Classic 8-Color Cycle Pack',
    desc: 'Unlocks Neon Rose, Solar Amber, Ember, Phosphor Mint & Ultraviolet in your color shifter.',
    price: 600,
    category: 'theme',
    iconName: 'palette',
    swatch: '#D946EF',
  },
  {
    id: 'theme_crimson',
    name: 'Theme: Crimson Clinical',
    desc: 'High-contrast medical crimson accent palette for your UI & charts.',
    price: 400,
    category: 'theme',
    iconName: 'sparkles',
    swatch: '#F43F5E',
    isNew: true,
  },
  {
    id: 'theme_gold',
    name: 'Theme: Obsidian Gold',
    desc: 'Refined obsidian-and-gold arena accent palette.',
    price: 550,
    category: 'theme',
    iconName: 'sun',
    swatch: '#EAB308',
    isNew: true,
  },
  {
    id: 'theme_biovolt',
    name: 'Theme: Bio Volt',
    desc: 'Crisp electric botanical lime accent across the workspace.',
    price: 450,
    category: 'theme',
    iconName: 'zap',
    swatch: '#A3E635',
  },
  {
    id: 'theme_sakura',
    name: 'Theme: Sakura Dusk',
    desc: 'Soft blush-pink and rose highlight palette for calm night study.',
    price: 350,
    category: 'theme',
    iconName: 'sparkles',
    swatch: '#F472B6',
    isNew: true,
  },
  {
    id: 'theme_sapphire',
    name: 'Theme: Deep Sapphire',
    desc: 'Focused cobalt-blue precision palette inspired by surgical lighting.',
    price: 400,
    category: 'theme',
    iconName: 'shield',
    swatch: '#3B82F6',
    isNew: true,
  },
  {
    id: 'theme_amethyst',
    name: 'Theme: Royal Amethyst',
    desc: 'Rich ultraviolet-lavender gradient accents across UI & charts.',
    price: 450,
    category: 'theme',
    iconName: 'crown',
    swatch: '#A855F7',
    isNew: true,
  },
  {
    id: 'theme_copper',
    name: 'Theme: Molten Copper',
    desc: 'Warm burnt-copper accent glow with peach secondary highlights.',
    price: 450,
    category: 'theme',
    iconName: 'flame',
    swatch: '#EA580C',
    isNew: true,
  },
  {
    id: 'theme_abyssal',
    name: 'Theme: Abyssal Teal',
    desc: 'Deep oceanic teal paired with crisp seafoam secondary glow.',
    price: 400,
    category: 'theme',
    iconName: 'palette',
    swatch: '#14B8A6',
    isNew: true,
  },
  {
    id: 'theme_pearl',
    name: 'Theme: Titanium Ice',
    desc: 'Minimalist monochrome silver-slate stealth palette for zero distraction.',
    price: 600,
    category: 'theme',
    iconName: 'sun',
    swatch: '#E2E8F0',
    isNew: true,
  },
  // Functional Power-ups & Audio
  {
    id: 'powerup_freeze',
    name: 'Streak Freeze Shield',
    desc: 'Consumable: automatically protects your study streak if you miss 1 day.',
    price: 200,
    category: 'powerup',
    iconName: 'snowflake',
    swatch: '#38BDF8',
    consumable: true,
    isNew: true,
  },
  {
    id: 'audio_pro',
    name: 'Focus Audio: Deep Rain & Alpha Pro',
    desc: 'Unlocks Binaural 10Hz Alpha Study Drone and Layered Night Rain soundscapes in the Timer.',
    price: 350,
    category: 'audio',
    iconName: 'headphones',
    swatch: '#00D9B5',
    isNew: true,
  },
];

export const THOUGHTS: string[] = [
  'Discipline is choosing between what you want now and what you want most.',
  'Small daily improvements over time lead to stunning results.',
  'NCERT revised five times beats five reference books read once.',
  'Consistency is what transforms average into a top All-India Rank.',
  'Your competition is not other aspirants. It is yesterday’s procrastination.',
  'Every solved mock error is 5 marks earned on May 2, 2027.',
  'Physics rewards clarity of concepts, not blind formula cramming.',
  'A river cuts through rock not because of its power, but its persistence.',
  'Focus on accuracy first; speed is the natural byproduct of mastery.',
  'Hard work beats talent when talent skips revision.',
  'Show up on the low-energy days—that is where ranks are built.',
  'One focused 90-minute block beats four distracted hours.',
];

export const GREETING_SUBTITLES: string[] = [
  'Precision over panic. Every chapter counts.',
  'One focused day closer to NEET 2027.',
  'Build the revision habit, the rank follows.',
  'Clarity in concepts, accuracy under pressure.',
  'Small wins stacked daily win May 2.',
];
