import { RESUME_MOCK_DATA } from './resumeMockData.js';
import type { ResumeData } from './resumeMockData.js';

export type RoomId =
  | 'tree-of-knowledge'
  | 'academic-career-hall'
  | 'invention-laboratory'
  | 'memory-library'
  | 'witch-sanctuary'
  | 'observatory-quests';

export interface PortfolioProfile {
  ownerName: string;
  roleTitle: string;
  location: string;
  motto: string;
  bio: string;
  email: string;
  website: string;
  availability: string;
}

export type ZoneEffectType =
  | 'tree-blossom'
  | 'trophy-sparkle'
  | 'book-glow'
  | 'alchemy-bubbles'
  | 'arcane-ring'
  | 'hologram-pulse'
  | 'photo-memories'
  | 'hearth-cozy'
  | 'constellation';

export interface RoomRelic {
  id: string;
  title: string;
  subtitle: string;
  period: string;
  category: 'Academics & Career' | 'Inventions' | 'Activities' | 'Personal' | 'Current Quests' | 'Growth';
  /** Percentage coordinates (0-100) inside the room's 16:9 3D isometric cutaway image */
  x: number;
  y: number;
  effectType?: ZoneEffectType;
  summary: string;
  details: string[];
  metrics?: string;
  craftTags: string[];
  imageUrl?: string;
  linkLabel?: string;
  linkHref?: string;
}

export interface AcademyRoom {
  id: RoomId;
  order: number;
  name: string;
  shortName: string;
  wingLabel: string;
  portfolioSection: string;
  /** Percentage coordinates (0-100) on the master 16:9 world map */
  mapX: number;
  mapY: number;
  /** Waypoint ID where Pang stands when visiting this room */
  waypointId: string;
  /** Zoom focus origin (percentage) when magnifying this wing on the world map */
  focusOriginX: number;
  focusOriginY: number;
  /** Isometric 3D corner cutaway artwork path */
  interiorImage: string;
  /** Focal crop framing ('left' | 'right' | 'center') */
  interiorFocus: 'left' | 'right' | 'center';
  architecturalStyle: string;
  lightingMood: string;
  story: string;
  ambientNote: string;
  relics: RoomRelic[];
}

export interface Waypoint {
  id: string;
  x: number;
  y: number;
  neighbors: string[];
  roomId?: RoomId;
}

export type GrowthStage = 'seed' | 'sprout' | 'flower' | 'fruit' | 'gold-fruit';

export interface LearningMilestone {
  id: string;
  title: string;
  category: string;
  stage: GrowthStage;
  date: string;
  note: string;
}

export interface PortfolioSnapshot {
  profile: PortfolioProfile;
  resume: ResumeData;
  rooms: AcademyRoom[];
  learningMilestones: LearningMilestone[];
}

export const WORLD_MAP_IMAGE = '/src/assets/images/academy_world_map_purple.png';

export const DEFAULT_PROFILE: PortfolioProfile = {
  ownerName: 'Kanlayanee Sangnaree (Pang)',
  roleTitle: 'Software Engineering Student · Thammasat University',
  location: 'Pathum Thani / Bangkok, Thailand',
  motto: 'Growing every lesson into living craft, one quest at a time.',
  bio: 'Software Engineering student at Thammasat University interested in Software Development, AI Engineering, Business Analysis, and Project Management.',
  email: 'kanlayanee.sangnaree@example.com [Mock]',
  website: 'kanlaya-academy.vercel.app',
  availability: 'Open for Software Engineering, AI Engineering, BA & PM opportunities',
};

export const WAYPOINTS: Record<string, Waypoint> = {
  south_road: {
    id: 'south_road',
    x: 20,
    y: 92,
    neighbors: ['entrance_steps', 'front_plaza'],
  },
  entrance_steps: {
    id: 'entrance_steps',
    x: 15,
    y: 86,
    neighbors: ['south_road', 'front_plaza'],
  },
  front_plaza: {
    id: 'front_plaza',
    x: 34.5,
    y: 86.5,
    neighbors: ['south_road', 'entrance_steps', 'gate_arch', 'lab_stairs_bottom'],
  },
  gate_arch: {
    id: 'gate_arch',
    x: 38.2,
    y: 77.5,
    neighbors: ['front_plaza', 'courtyard_sw'],
  },
  courtyard_sw: {
    id: 'courtyard_sw',
    x: 42.5,
    y: 67.5,
    neighbors: ['gate_arch', 'great_hall_cloister', 'tree_courtyard', 'lab_stairs_top'],
  },
  great_hall_cloister: {
    id: 'great_hall_cloister',
    x: 35.5,
    y: 62.5,
    neighbors: ['courtyard_sw', 'academic_career_hall', 'courtyard_west'],
  },
  academic_career_hall: {
    id: 'academic_career_hall',
    x: 27.5,
    y: 58,
    neighbors: ['great_hall_cloister'],
    roomId: 'academic-career-hall',
  },
  courtyard_west: {
    id: 'courtyard_west',
    x: 41.5,
    y: 52.5,
    neighbors: ['great_hall_cloister', 'tree_courtyard', 'tree_north'],
  },
  tree_courtyard: {
    id: 'tree_courtyard',
    x: 50,
    y: 61,
    neighbors: ['courtyard_sw', 'courtyard_west', 'tree_north', 'east_cloister', 'lab_stairs_top'],
    roomId: 'tree-of-knowledge',
  },
  tree_north: {
    id: 'tree_north',
    x: 50.5,
    y: 41.5,
    neighbors: ['tree_courtyard', 'courtyard_west', 'north_arch', 'east_cloister'],
  },
  north_arch: {
    id: 'north_arch',
    x: 52.5,
    y: 31,
    neighbors: ['tree_north', 'observatory_quests', 'memory_library'],
  },
  observatory_quests: {
    id: 'observatory_quests',
    x: 55.8,
    y: 17.5,
    neighbors: ['north_arch'],
    roomId: 'observatory-quests',
  },
  memory_library: {
    id: 'memory_library',
    x: 63.5,
    y: 35.5,
    neighbors: ['north_arch', 'witch_sanctuary', 'east_cloister'],
    roomId: 'memory-library',
  },
  witch_sanctuary: {
    id: 'witch_sanctuary',
    x: 72.2,
    y: 34.5,
    neighbors: ['memory_library'],
    roomId: 'witch-sanctuary',
  },
  east_cloister: {
    id: 'east_cloister',
    x: 62.5,
    y: 55,
    neighbors: ['tree_courtyard', 'tree_north', 'memory_library', 'lab_stairs_top'],
  },
  lab_stairs_top: {
    id: 'lab_stairs_top',
    x: 55.5,
    y: 74,
    neighbors: ['courtyard_sw', 'tree_courtyard', 'east_cloister', 'lab_stairs_bottom', 'invention_lab'],
  },
  lab_stairs_bottom: {
    id: 'lab_stairs_bottom',
    x: 53.5,
    y: 88,
    neighbors: ['front_plaza', 'lab_stairs_top', 'lab_front'],
  },
  lab_front: {
    id: 'lab_front',
    x: 69,
    y: 85.5,
    neighbors: ['lab_stairs_bottom', 'invention_lab'],
  },
  invention_lab: {
    id: 'invention_lab',
    x: 65,
    y: 75.5,
    neighbors: ['lab_stairs_top', 'lab_front'],
    roomId: 'invention-laboratory',
  },
};

export const ACADEMY_ROOMS: AcademyRoom[] = [
  {
    id: 'tree-of-knowledge',
    order: 1,
    name: 'Tree of Knowledge Courtyard',
    shortName: '01 Tree of Knowledge',
    wingLabel: 'Central Cloister · Heart of Growth',
    portfolioSection: 'Skills & Learning Progression',
    mapX: 50,
    mapY: 50,
    waypointId: 'tree_courtyard',
    focusOriginX: 50,
    focusOriginY: 52,
    interiorImage: '/src/assets/images/room_01_tree.png',
    interiorFocus: 'center',
    architecturalStyle: '3D Isometric Cloister & Living Golden Canopy',
    lightingMood: 'Warm Amber Lantern Blossoms & Starlight',
    story:
      'At the heart of Kanlaya Academy stands the golden Tree of Knowledge. Its roots, branches, blossoms, and golden fruits grow deterministically from Pang’s real skills and completed learning milestones.',
    ambientNote: 'Owner Mode lets Pang plant new learning milestones here to grow the tree.',
    relics: [
      {
        id: 'tree-canopy',
        title: 'Golden Canopy & Skill Branches',
        subtitle: 'Core Disciplines & Career Tracks',
        period: 'Active Growth',
        category: 'Growth',
        x: 50,
        y: 34,
        effectType: 'tree-blossom',
        summary:
          'Interlocking branches representing Pang’s core focus areas: Software Engineering, AI Engineering, Business Analysis, and Project Management.',
        details: [
          'Software Engineering: TypeScript, React, HTML5 Canvas, Node.js, REST APIs.',
          'AI & Data: Exploring LLM workflows, prompt engineering, and applied AI tools.',
          'Analysis & Leadership: Business Analysis, requirements modeling, and agile Project Management.',
        ],
        craftTags: ['Software Engineering', 'AI Engineering', 'Business Analysis', 'Project Management'],
      },
      {
        id: 'tree-roots',
        title: 'Carved Stone Roots',
        subtitle: 'Thammasat University SE Foundation',
        period: 'Academic Roots',
        category: 'Growth',
        x: 34,
        y: 58,
        effectType: 'arcane-ring',
        summary:
          'Computer science, algorithms, software architecture, and collaborative engineering practices learned at Thammasat University.',
        details: [
          'Object-oriented design, data structures, databases, and full-stack web engineering.',
          'Testing discipline (TDD), clean modular design, and maintainable documentation.',
        ],
        craftTags: ['Thammasat SE', 'Architecture', 'Clean Code'],
      },
      {
        id: 'tree-fruits',
        title: 'Lantern Fruits & Milestones',
        subtitle: 'Applied Knowledge & Achievements',
        period: 'Continuous Progress',
        category: 'Growth',
        x: 68,
        y: 56,
        effectType: 'tree-blossom',
        summary:
          'Every real-world project, internship task, and self-study milestone blooms into a glowing golden fruit on the courtyard tree.',
        details: [
          'Stream I.T. Consulting internship experience.',
          'Real-world projects: BCC, IRMS, EN66 Reunion, LINE Mini App, and Kanlaya Academy.',
        ],
        craftTags: ['Milestones', 'Continuous Learning', 'Applied Craft'],
      },
    ],
  },
  {
    id: 'academic-career-hall',
    order: 2,
    name: 'Academic & Career Hall',
    shortName: '02 Academic & Career',
    wingLabel: 'West Gothic Hall · Credentials & Experience',
    portfolioSection: 'Education, Internship & Certificates',
    mapX: 26.5,
    mapY: 57,
    waypointId: 'academic_career_hall',
    focusOriginX: 28,
    focusOriginY: 56,
    interiorImage: '/src/assets/images/room_02_academic_career.png',
    interiorFocus: 'center',
    architecturalStyle: '3D Isometric Gothic Oak Study Hall',
    lightingMood: 'Warm Brass Lamps & Hearthlight',
    story:
      'A warm oak-paneled hall uniting Pang’s academic journey at Thammasat University, her internship at Stream I.T. Consulting, and her verified certificates and awards.',
    ambientNote: 'Select any shelf or desk to zoom in and inspect credentials.',
    relics: [
      {
        id: 'hall-trophies',
        title: 'Oak Trophy & Certificate Cabinet',
        subtitle: 'Honors, Certificates & Recognition [Mock]',
        period: 'Academic & Competition Records',
        category: 'Academics & Career',
        x: 24,
        y: 44,
        effectType: 'trophy-sparkle',
        summary:
          'Placeholder cabinet for verified academic awards, certificates, and competition recognitions uploaded by Pang.',
        details: [
          '[Mock Entry] Verified certificates and competition awards will be uploaded via Owner Mode.',
          'Supports attaching certificate photos or PDFs directly to this cabinet.',
        ],
        craftTags: ['Certificates', 'Awards', 'Verified Records'],
      },
      {
        id: 'hall-diplomas',
        title: 'Thammasat University Scholar Desk',
        subtitle: 'B.Eng. in Software Engineering',
        period: 'Thammasat University',
        category: 'Academics & Career',
        x: 50,
        y: 56,
        effectType: 'book-glow',
        summary:
          'Software Engineering undergraduate at Thammasat University focusing on full-stack development, AI engineering, and business analysis.',
        details: [
          'Coursework spanning Software Design, Web & Mobile Systems, Databases, and Project Management.',
          'Optional GPA or transcript highlights can be published via Owner Mode.',
        ],
        craftTags: ['Thammasat University', 'Software Engineering', 'Coursework'],
      },
      {
        id: 'hall-internship',
        title: 'Stream I.T. Consulting Guild Board',
        subtitle: 'Software Engineering Internship [Mock Summary]',
        period: 'Stream I.T. Consulting',
        category: 'Academics & Career',
        x: 74,
        y: 45,
        effectType: 'arcane-ring',
        summary:
          'Hands-on industry internship experience at Stream I.T. Consulting contributing to software engineering and team delivery workflows.',
        details: [
          'Collaborated with engineering and analysis teams on enterprise web applications [Mock detail — editable by owner].',
          'Applied Git, TypeScript/React, API integration, and structured testing.',
        ],
        craftTags: ['Stream I.T. Consulting', 'Internship', 'Team Delivery'],
      },
    ],
  },
  {
    id: 'invention-laboratory',
    order: 3,
    name: 'Magical Invention Lab',
    shortName: '03 Invention Lab',
    wingLabel: 'Southeast Workshop · Projects & Prototypes',
    portfolioSection: 'Software & AI Projects',
    mapX: 65,
    mapY: 74,
    waypointId: 'invention_lab',
    focusOriginX: 65,
    focusOriginY: 74,
    interiorImage: '/src/assets/images/room_03_invention_lab.png',
    interiorFocus: 'center',
    architecturalStyle: '3D Isometric Alchemical Workshop',
    lightingMood: 'Glowing Amber Candles & Arcane Cyan Crystals',
    story:
      'An isometric workshop brimming with glowing potions, pinned schematics, and arcane prototypes — housing Pang’s software engineering and AI projects.',
    ambientNote: 'Walk up to any workbench to zoom into project architecture and demos.',
    relics: [
      {
        id: 'lab-alembics',
        title: 'Left Potion Bench (BCC & IRMS)',
        subtitle: 'Enterprise & System Projects [Mock Summary]',
        period: 'Verified Contributions',
        category: 'Inventions',
        x: 24,
        y: 54,
        effectType: 'alchemy-bubbles',
        summary:
          'Contributions to BCC and IRMS systems — awaiting owner-approved architecture notes, screenshots, and repository links.',
        details: [
          'BCC: [Mock placeholder — add verified responsibilities and tech stack via Owner Mode].',
          'IRMS: [Mock placeholder — add verified system modules and outcomes via Owner Mode].',
        ],
        craftTags: ['BCC', 'IRMS', 'Systems Engineering'],
      },
      {
        id: 'lab-workbench',
        title: 'Center Blueprint Workbench',
        subtitle: 'EN66 Reunion & LINE Mini App',
        period: 'Web & LINE Mini App',
        category: 'Inventions',
        x: 50,
        y: 58,
        effectType: 'arcane-ring',
        summary:
          'Interactive event web and LINE Mini App experience built for community engagement and seamless mobile access.',
        details: [
          'EN66 Reunion & LINE Mini App: Designed intuitive mobile-first flows inside the LINE ecosystem.',
          'Add live screenshots, demo URLs, and GitHub links anytime via Owner Mode.',
        ],
        craftTags: ['LINE Mini App', 'EN66 Reunion', 'Frontend UX'],
      },
      {
        id: 'lab-crystal',
        title: 'Arcane Crystal & AI Console',
        subtitle: 'Kanlaya Academy & AI Explorations',
        period: '2026 · Personal Flagship',
        category: 'Inventions',
        x: 76,
        y: 48,
        effectType: 'hologram-pulse',
        summary:
          'An interactive isometric pixel-art portfolio RPG built with React, TypeScript, HTML5 Canvas, and an Express upload/CMS API.',
        details: [
          'Combines a modern framed resume, math travel spells, and playable 3D-style rooms.',
          'Built as a personal software engineering & AI craft showcase.',
        ],
        craftTags: ['React', 'TypeScript', 'Canvas 2D', 'AI Engineering'],
      },
    ],
  },
  {
    id: 'memory-library',
    order: 4,
    name: 'Memory Library & Activities',
    shortName: '04 Memory Library',
    wingLabel: 'Northeast Archive · University Life',
    portfolioSection: 'Activities, Leadership & Memories',
    mapX: 64.5,
    mapY: 27,
    waypointId: 'memory_library',
    focusOriginX: 64,
    focusOriginY: 28,
    interiorImage: '/src/assets/images/room_04_memory_library.png',
    interiorFocus: 'center',
    architecturalStyle: '3D Isometric Double-Height Mahogany Library',
    lightingMood: 'Warm Reading Lamps & Moonlit Lancets',
    story:
      'Floor-to-ceiling mahogany shelves and open photo-album tables preserve Pang’s university activities, teamwork, leadership experiences, and cherished memories.',
    ambientNote: 'Pang’s black cat loves napping quietly beside the warm reading armchairs.',
    relics: [
      {
        id: 'lib-albums',
        title: 'Center Photo Album & Activities Table',
        subtitle: 'University Activities, Camps & Photo Archive [Mock]',
        period: 'Thammasat University',
        category: 'Activities',
        x: 50,
        y: 58,
        effectType: 'photo-memories',
        summary:
          'An open photo-album table preserving Pang’s university activities, faculty events, and memorable team moments.',
        details: [
          '[Mock Entry] Upload real activity photos and event stories via Owner Mode.',
          'Highlights hands-on teamwork, event coordination, and community participation.',
        ],
        craftTags: ['Activities', 'Photo Archive', 'Community'],
      },
      {
        id: 'lib-shelves',
        title: 'Mahogany Bookshelves & Notes',
        subtitle: 'Books, Study Notes & Key Takeaways [Mock]',
        period: 'Reading & Reflection',
        category: 'Activities',
        x: 24,
        y: 44,
        effectType: 'book-glow',
        summary:
          'Books, workshop notes, and lessons learned from software engineering and cross-functional projects.',
        details: [
          '[Mock Entry] Add favorite books, articles, and key takeaways via Owner Mode.',
        ],
        craftTags: ['Books', 'Study Notes', 'Takeaways'],
      },
      {
        id: 'lib-alcove',
        title: 'Moonlit Armchair Alcove',
        subtitle: 'Teamwork & Leadership Reflections',
        period: 'Reflections',
        category: 'Activities',
        x: 74,
        y: 52,
        effectType: 'trophy-sparkle',
        summary:
          'Reflections on collaborating with peers, balancing engineering rigor with empathy, and leading group projects.',
        details: [
          'Growing both technical depth and cross-functional communication.',
        ],
        craftTags: ['Collaboration', 'Leadership', 'Communication'],
      },
    ],
  },
  {
    id: 'witch-sanctuary',
    order: 5,
    name: 'Witch Sanctuary',
    shortName: '05 Witch Sanctuary',
    wingLabel: 'East Turret · Personal Quarters',
    portfolioSection: 'Personality, Hobbies & Familiar',
    mapX: 72.8,
    mapY: 33,
    waypointId: 'witch_sanctuary',
    focusOriginX: 72,
    focusOriginY: 34,
    interiorImage: '/src/assets/images/room_05_witch_sanctuary.png',
    interiorFocus: 'center',
    architecturalStyle: '3D Isometric Gabled Timber Bedroom',
    lightingMood: 'Candlelit Writing Desk & Hearth Glow',
    story:
      'Pang’s cozy personal sanctuary above the library — complete with a burgundy velvet canopy bed, candlelit diary desk, and a soft hearthside cushion for her black cat familiar.',
    ambientNote: 'Pet the black cat on the rug or inspect Pang’s personal desk.',
    relics: [
      {
        id: 'bed-hearth',
        title: 'Hearthside Cat Cushion',
        subtitle: 'Pang’s Black Cat Familiar',
        period: 'Daily Companion',
        category: 'Personal',
        x: 24,
        y: 62,
        effectType: 'hearth-cozy',
        summary:
          'A small female black cat with golden eyes and a tiny bell collar who follows Pang across every wing and loves afternoon naps by the fire.',
        details: [
          'Click the black cat anywhere in the academy or rooms to pet her and hear her purr.',
          'Always ready to offer a gentle hint when solving travel spells.',
        ],
        craftTags: ['Black Cat Familiar', 'Cozy Craft', 'Companion'],
      },
      {
        id: 'bed-desk',
        title: 'Candlelit Diary & Sketchbook Desk',
        subtitle: 'Hobbies, Interests & Creative Side',
        period: 'Off-Screen Joys',
        category: 'Personal',
        x: 48,
        y: 56,
        effectType: 'book-glow',
        summary:
          'Pixel-art worldbuilding, interactive storytelling, cozy fantasy aesthetics, and turning personal learning into playful software.',
        details: [
          'Loves blending clean engineering architecture with whimsical, memorable UX.',
          '[Mock] Add favorite books, music, or personal stories via Owner Mode.',
        ],
        craftTags: ['Pixel Art', 'Storytelling', 'Creative Tech'],
      },
      {
        id: 'bed-canopy',
        title: 'Burgundy Canopy Bed',
        subtitle: 'Values & Sustainable Pace',
        period: 'How Pang Works',
        category: 'Personal',
        x: 74,
        y: 48,
        effectType: 'hearth-cozy',
        summary:
          'Believes in thoughtful problem-solving, kindness in collaboration, and steady curiosity over burnout.',
        details: [
          'Balances technical implementation with user empathy and clear documentation.',
        ],
        craftTags: ['Values', 'Calm Engineering', 'Curiosity'],
      },
    ],
  },
  {
    id: 'observatory-quests',
    order: 6,
    name: 'Observatory of Current Quests',
    shortName: '06 Current Quests',
    wingLabel: 'North Spire · Future & Contact',
    portfolioSection: 'Current Interests, Goals & Contact',
    mapX: 55.8,
    mapY: 12,
    waypointId: 'observatory_quests',
    focusOriginX: 56,
    focusOriginY: 18,
    interiorImage: '/src/assets/images/room_06_observatory.png',
    interiorFocus: 'center',
    architecturalStyle: '3D Isometric Stone Spire & Brass Observatory',
    lightingMood: 'Starlight Canopy & Brass Orrery Glow',
    story:
      'High above the purple rooftops, this starlit observatory charts what Pang is actively exploring right now — AI Engineering, Business Analysis, Project Management — along with her future roadmap and contact desk.',
    ambientNote: 'Look through the telescope or open the correspondence desk to reach Pang.',
    relics: [
      {
        id: 'astro-charts',
        title: 'Correspondence & Contact Desk',
        subtitle: 'Send a Letter to Pang',
        period: 'Open for Opportunities',
        category: 'Current Quests',
        x: 24,
        y: 56,
        effectType: 'book-glow',
        summary:
          'Looking to collaborate on software engineering, AI prototypes, or product/project roles? Reach out directly from the observatory desk.',
        details: [
          'Use the email actions below or download Pang’s Resume PDF from the Portfolio button.',
        ],
        craftTags: ['Contact', 'Collaboration', 'Opportunities'],
      },
      {
        id: 'astro-orrery',
        title: 'Center Quest Map & Orrery',
        subtitle: 'Current Interests & Active Focus',
        period: 'Right Now',
        category: 'Current Quests',
        x: 50,
        y: 56,
        effectType: 'arcane-ring',
        summary:
          'Currently diving deeper into AI Engineering workflows, Business Analysis frameworks, and Project Management practices alongside full-stack TypeScript.',
        details: [
          'Building practical AI-assisted applications and interactive user experiences.',
          'Bridging technical implementation with stakeholder requirements and delivery planning.',
        ],
        craftTags: ['AI Engineering', 'Business Analysis', 'Project Management'],
      },
      {
        id: 'astro-telescope',
        title: 'Antique Brass Telescope',
        subtitle: 'Career Roadmap & Future Horizons',
        period: 'Next Chapter',
        category: 'Current Quests',
        x: 74,
        y: 42,
        effectType: 'constellation',
        summary:
          'Charting a path from Software Engineering student to versatile engineer and future Technical Project Manager / Product-minded Builder.',
        details: [
          'Short-term: Ship impactful full-stack & AI projects and grow industry experience.',
          'Long-term: Lead cross-functional software teams building thoughtful digital products.',
        ],
        craftTags: ['Career Roadmap', 'Future Goals', 'Leadership'],
      },
    ],
  },
];

export const DEFAULT_LEARNING_MILESTONES: LearningMilestone[] = [
  {
    id: 'lm-se-foundation',
    title: 'Thammasat Software Engineering Core',
    category: 'Software Engineering',
    stage: 'fruit',
    date: '2025',
    note: '[Mock] Core CS, software architecture, and collaborative development foundations.',
  },
  {
    id: 'lm-stream-intern',
    title: 'Stream I.T. Consulting Internship',
    category: 'Industry Experience',
    stage: 'gold-fruit',
    date: '2025',
    note: '[Mock] Applied engineering workflows in an enterprise consulting environment.',
  },
  {
    id: 'lm-ai-exploration',
    title: 'AI Engineering & LLM Workflows',
    category: 'AI Engineering',
    stage: 'flower',
    date: '2026',
    note: 'Exploring structured AI integration, tooling, and interactive applications.',
  },
  {
    id: 'lm-ba-pm',
    title: 'Business Analysis & Project Management',
    category: 'BA & PM',
    stage: 'sprout',
    date: '2026',
    note: 'Developing requirements analysis, milestone planning, and stakeholder communication.',
  },
];

export const DEFAULT_PORTFOLIO_SNAPSHOT: PortfolioSnapshot = {
  profile: DEFAULT_PROFILE,
  resume: RESUME_MOCK_DATA,
  rooms: ACADEMY_ROOMS,
  learningMilestones: DEFAULT_LEARNING_MILESTONES,
};

export const ROOM_MAP: Record<RoomId, AcademyRoom> = ACADEMY_ROOMS.reduce(
  (acc, room) => {
    acc[room.id] = room;
    return acc;
  },
  {} as Record<RoomId, AcademyRoom>
);

export const TOTAL_RELICS = ACADEMY_ROOMS.reduce((sum, room) => sum + room.relics.length, 0);

/**
 * Compute shortest path between two waypoint IDs using Dijkstra over Euclidean distance.
 */
export function findWaypointPath(startId: string, endId: string): Waypoint[] {
  if (startId === endId) {
    return WAYPOINTS[startId] ? [WAYPOINTS[startId]] : [];
  }

  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};
  const unvisited = new Set<string>(Object.keys(WAYPOINTS));

  for (const id of unvisited) {
    dist[id] = Infinity;
    prev[id] = null;
  }
  dist[startId] = 0;

  while (unvisited.size > 0) {
    let current: string | null = null;
    let best = Infinity;
    for (const id of unvisited) {
      if (dist[id] < best) {
        best = dist[id];
        current = id;
      }
    }

    if (!current || best === Infinity) break;
    if (current === endId) break;
    unvisited.delete(current);

    const wp = WAYPOINTS[current];
    for (const neighborId of wp.neighbors) {
      if (!unvisited.has(neighborId)) continue;
      const neighbor = WAYPOINTS[neighborId];
      const stepDist = Math.hypot(neighbor.x - wp.x, neighbor.y - wp.y);
      const alt = dist[current] + stepDist;
      if (alt < dist[neighborId]) {
        dist[neighborId] = alt;
        prev[neighborId] = current;
      }
    }
  }

  const path: Waypoint[] = [];
  let cursor: string | null = endId;
  while (cursor) {
    const wp = WAYPOINTS[cursor];
    if (wp) path.unshift(wp);
    cursor = prev[cursor];
  }

  if (path.length === 0 || path[0].id !== startId) {
    return WAYPOINTS[endId] ? [WAYPOINTS[endId]] : [];
  }
  return path;
}

/**
 * Find the nearest waypoint to an arbitrary (x%, y%) world coordinate.
 */
export function findNearestWaypoint(x: number, y: number): Waypoint {
  let nearest = WAYPOINTS.tree_courtyard;
  let best = Infinity;
  for (const wp of Object.values(WAYPOINTS)) {
    const d = Math.hypot(wp.x - x, wp.y - y);
    if (d < best) {
      best = d;
      nearest = wp;
    }
  }
  return nearest;
}
