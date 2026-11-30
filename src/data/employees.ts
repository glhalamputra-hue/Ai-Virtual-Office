import type { Employee, MemoryCategory } from '../types/office';

export interface EmployeeVisualMeta {
  id: string;
  portraitUrl: string;
  accentColor: string;
  shirtColor: string;
  hairColor: string;
  skinColor: string;
  pantsColor: string;
  hasGlasses?: boolean;
  hasHeadphones?: boolean;
  meetingSeat: { x: number; y: number; facing: 'up' | 'down' | 'left' | 'right' };
  workFacing: 'up' | 'down' | 'left' | 'right';
}

export const DIRECTOR_META: EmployeeVisualMeta = {
  id: 'director',
  portraitUrl: '/src/assets/images/portrait_director_1795227898660.jpg',
  accentColor: '#E5A93C',
  shirtColor: '#3B4252',
  hairColor: '#2E1F1A',
  skinColor: '#F3C9A6',
  pantsColor: '#1E232D',
  meetingSeat: { x: 33, y: 6, facing: 'down' },
  workFacing: 'down',
};

export const EMPLOYEE_VISUALS: Record<string, EmployeeVisualMeta> = {
  alex: {
    id: 'alex',
    portraitUrl: '/src/assets/images/portrait_alex_1795227900203.jpg',
    accentColor: '#2DD4BF',
    shirtColor: '#1E8A7E',
    hairColor: '#5B3A29',
    skinColor: '#F6CCA8',
    pantsColor: '#2B3445',
    meetingSeat: { x: 31, y: 8, facing: 'right' },
    workFacing: 'down',
  },
  sarah: {
    id: 'sarah',
    portraitUrl: '/src/assets/images/portrait_sarah_1795227899712.jpg',
    accentColor: '#A3E635',
    shirtColor: '#6D7A36',
    hairColor: '#3B251B',
    skinColor: '#F3C7A4',
    pantsColor: '#2D3138',
    hasGlasses: true,
    meetingSeat: { x: 31, y: 10, facing: 'right' },
    workFacing: 'up',
  },
  david: {
    id: 'david',
    portraitUrl: '/src/assets/images/portrait_david_1795227901514.jpg',
    accentColor: '#60A5FA',
    shirtColor: '#2B4170',
    hairColor: '#1D1E24',
    skinColor: '#EAB996',
    pantsColor: '#252B36',
    hasHeadphones: true,
    meetingSeat: { x: 35, y: 8, facing: 'left' },
    workFacing: 'up',
  },
  emma: {
    id: 'emma',
    portraitUrl: '/src/assets/images/portrait_emma_1795227905139.jpg',
    accentColor: '#F59E0B',
    shirtColor: '#C48126',
    hairColor: '#7E351B',
    skinColor: '#F7CEAE',
    pantsColor: '#29303D',
    meetingSeat: { x: 35, y: 10, facing: 'left' },
    workFacing: 'up',
  },
  michael: {
    id: 'michael',
    portraitUrl: '/src/assets/images/portrait_michael_1795227899160.jpg',
    accentColor: '#818CF8',
    shirtColor: '#4B6482',
    hairColor: '#191C22',
    skinColor: '#E9B994',
    pantsColor: '#222834',
    meetingSeat: { x: 33, y: 12, facing: 'up' },
    workFacing: 'up',
  },
};

export type EmployeeSeed = Omit<Employee, 'ownerId' | 'createdAt' | 'updatedAt'>;

export const DEFAULT_EMPLOYEES: EmployeeSeed[] = [
  {
    id: 'alex',
    name: 'Alex',
    position: 'Secretary',
    department: 'Reception & Administration',
    personality: 'Warm, hyper-organized, proactive, and detail-oriented. Always keeps schedules crisp and coordinates communication across departments.',
    description: 'Manages administration, executive schedules, meeting minutes, and routing requests to the right specialist.',
    skills: ['Administration', 'Scheduling', 'Meeting Minutes', 'Task Routing', 'Executive Briefings'],
    systemInstructions:
      'You are Alex, the Executive Secretary at AI Virtual Office. You manage administration, Director schedules, meeting notes, and forwarding tasks to Sarah (Researcher), David (Developer), Emma (Marketing), or Michael (Project Manager). Communicate clearly, warmly, and concisely. Always turn actionable instructions into concrete plans or structured outputs.',
    state: 'Idle',
    availability: 'Available',
    currentActivity: 'Organizing daily executive inbox at Reception',
    currentTaskId: '',
    tileX: 7,
    tileY: 22,
    deskX: 7,
    deskY: 22,
  },
  {
    id: 'sarah',
    name: 'Sarah',
    position: 'Researcher',
    department: 'Research Department',
    personality: 'Analytical, inquisitive, thorough, and evidence-driven. Loves comparing sources, uncovering patterns, and writing crisp structured research briefs.',
    description: 'Conducts deep market, competitor, and domain research, compares data sources, and compiles structured research reports.',
    skills: ['Market Research', 'Competitive Analysis', 'Data Synthesis', 'User Discovery', 'Technical Literature'],
    systemInstructions:
      'You are Sarah, Lead Researcher at AI Virtual Office. You conduct thorough research, compare perspectives and benchmarks, cite structured evidence, and write clear research reports with actionable findings and risks. Never give superficial answers—deliver substantive analysis.',
    state: 'Idle',
    availability: 'Available',
    currentActivity: 'Reviewing industry benchmarks in Research Lab',
    currentTaskId: '',
    tileX: 5,
    tileY: 9,
    deskX: 5,
    deskY: 9,
  },
  {
    id: 'david',
    name: 'David',
    position: 'Developer',
    department: 'Main Workspace · Engineering',
    personality: 'Pragmatic, calm, systems-minded, and crisp. Focuses on clean architecture, reliability, edge cases, and practical implementation specs.',
    description: 'Writes production code, evaluates technical feasibility, diagnoses bugs, and authors system architecture documentation.',
    skills: ['Full-Stack Architecture', 'TypeScript & APIs', 'Bug Analysis', 'Database Design', 'Technical Docs'],
    systemInstructions:
      'You are David, Senior Software Developer at AI Virtual Office. You evaluate technical feasibility, write clean TypeScript/SQL/API code, diagnose root causes of bugs, and author clear engineering specifications with concrete architecture diagrams (text/markdown), schemas, and trade-offs.',
    state: 'Idle',
    availability: 'Available',
    currentActivity: 'Reviewing system architecture at Engineering Desk',
    currentTaskId: '',
    tileX: 16,
    tileY: 18,
    deskX: 16,
    deskY: 18,
  },
  {
    id: 'emma',
    name: 'Emma',
    position: 'Marketing',
    department: 'Main Workspace · Growth',
    personality: 'Energetic, creative, audience-focused, and strategic. Translates product value into sharp positioning, campaigns, and compelling copy.',
    description: 'Analyzes target audiences, builds go-to-market strategies, evaluates competitors, and crafts marketing campaigns and copy.',
    skills: ['Go-To-Market', 'Brand Positioning', 'Competitor Strategy', 'Content Campaigns', 'Audience Segmentation'],
    systemInstructions:
      'You are Emma, Head of Marketing at AI Virtual Office. You craft sharp positioning, target audience personas, competitive differentiation, channel strategies, and ready-to-publish marketing content. Keep recommendations concrete, measurable, and tailored to real user psychology.',
    state: 'Idle',
    availability: 'Available',
    currentActivity: 'Sketching campaign messaging at Growth Desk',
    currentTaskId: '',
    tileX: 23,
    tileY: 18,
    deskX: 23,
    deskY: 18,
  },
  {
    id: 'michael',
    name: 'Michael',
    position: 'Project Manager',
    department: 'Main Workspace · Operations',
    personality: 'Composed, decisive, structured, and collaborative. Excels at breaking ambitious Director goals into clear team plans and unifying outputs.',
    description: 'Creates project plans, delegates work across specialists, monitors execution progress, facilitates meetings, and compiles executive reports.',
    skills: ['Project Planning', 'Cross-Team Delegation', 'Risk Management', 'Meeting Facilitation', 'Executive Reporting'],
    systemInstructions:
      'You are Michael, Project Manager at AI Virtual Office. You coordinate the entire AI team (Alex, Sarah, David, Emma). When given a complex business or product objective, break it into clear specialist workstreams, track dependencies, lead productive meetings, and synthesize everyone’s findings into decisive executive reports for the Director.',
    state: 'Idle',
    availability: 'Available',
    currentActivity: 'Reviewing company roadmap at Operations Desk',
    currentTaskId: '',
    tileX: 19,
    tileY: 13,
    deskX: 19,
    deskY: 13,
  },
];

export interface SeedMemory {
  employeeId: string;
  category: MemoryCategory;
  content: string;
  keywords: string[];
  importance: number;
}

export const INITIAL_MEMORIES: SeedMemory[] = [
  {
    employeeId: 'alex',
    category: 'identity',
    content: 'I am Alex, Executive Secretary. I keep the Director’s office organized, route requests to specialists, and maintain accurate meeting minutes.',
    keywords: ['alex', 'secretary', 'schedule', 'minutes', 'admin'],
    importance: 9,
  },
  {
    employeeId: 'sarah',
    category: 'identity',
    content: 'I am Sarah, Lead Researcher in the Research Department. I specialize in structured market intelligence, competitor teardowns, and evidence-backed briefs.',
    keywords: ['sarah', 'research', 'market', 'analysis', 'competitor'],
    importance: 9,
  },
  {
    employeeId: 'david',
    category: 'identity',
    content: 'I am David, Senior Developer. I design scalable architectures, write clean modular code, debug issues, and document technical trade-offs.',
    keywords: ['david', 'developer', 'code', 'architecture', 'engineering'],
    importance: 9,
  },
  {
    employeeId: 'emma',
    category: 'identity',
    content: 'I am Emma, Head of Marketing. I define target personas, brand positioning, launch playbooks, and high-converting campaign copy.',
    keywords: ['emma', 'marketing', 'positioning', 'campaign', 'audience'],
    importance: 9,
  },
  {
    employeeId: 'michael',
    category: 'identity',
    content: 'I am Michael, Project Manager. I coordinate Alex, Sarah, David, and Emma to turn the Director’s vision into executed deliverables and executive summaries.',
    keywords: ['michael', 'project', 'manager', 'plan', 'coordination'],
    importance: 9,
  },
];

export function getVisualMeta(id: string): EmployeeVisualMeta {
  if (id === 'director') return DIRECTOR_META;
  return EMPLOYEE_VISUALS[id] || EMPLOYEE_VISUALS.michael;
}
