import type { InteractiveObjectInfo } from '../types/office';

export const MAP_COLS = 40;
export const MAP_ROWS = 30;
export const TILE_SIZE = 32;

export type FloorType =
  | 'void'
  | 'wood_main'
  | 'wood_ceo'
  | 'wood_reception'
  | 'tile_research'
  | 'tile_pantry_a'
  | 'tile_pantry_b'
  | 'carpet_ceo'
  | 'carpet_meeting'
  | 'carpet_reception'
  | 'wall'
  | 'wall_glass'
  | 'door_floor';

export interface RoomZone {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  labelX: number;
  labelY: number;
}

export const ROOM_ZONES: RoomZone[] = [
  { id: 'research', name: 'Research Dept', x: 1, y: 1, w: 12, h: 15, labelX: 2, labelY: 2 },
  { id: 'ceo', name: 'CEO Office', x: 14, y: 1, w: 13, h: 9, labelX: 15, labelY: 2 },
  { id: 'meeting', name: 'Meeting Room', x: 28, y: 1, w: 11, h: 15, labelX: 29, labelY: 2 },
  { id: 'reception', name: 'Reception Area', x: 1, y: 17, w: 12, h: 12, labelX: 2, labelY: 18 },
  { id: 'workspace', name: 'Main Workspace', x: 14, y: 11, w: 13, h: 18, labelX: 15, labelY: 12 },
  { id: 'pantry', name: 'Pantry', x: 28, y: 17, w: 11, h: 12, labelX: 29, labelY: 18 },
];

export const OFFICE_OBJECTS: InteractiveObjectInfo[] = [
  // Research Department
  {
    id: 'obj_research_bookshelf_1',
    type: 'bookshelf',
    name: 'Research Archives',
    room: 'Research Dept',
    tileX: 2,
    tileY: 2,
    width: 3,
    height: 1,
    description: 'Curated library of industry studies, benchmarks, and stored AI employee memories.',
    actionLabel: 'Inspect Knowledge Base',
  },
  {
    id: 'obj_research_whiteboard',
    type: 'whiteboard',
    name: 'Research Hypotheses Board',
    room: 'Research Dept',
    tileX: 7,
    tileY: 1,
    width: 4,
    height: 1,
    description: 'Active discovery threads, competitive matrices, and project milestones.',
    actionLabel: 'View Active Projects',
  },
  {
    id: 'obj_sarah_desk',
    type: 'desk',
    name: "Sarah's Research Desk",
    room: 'Research Dept',
    tileX: 4,
    tileY: 7,
    width: 3,
    height: 1,
    description: 'Lead Researcher workstation equipped with dual reference monitors.',
    actionLabel: 'Check Sarah Status',
    ownerAgentId: 'sarah',
  },
  {
    id: 'obj_sarah_pc',
    type: 'computer',
    name: 'Research Terminal',
    room: 'Research Dept',
    tileX: 5,
    tileY: 7,
    width: 1,
    height: 1,
    description: 'Displays active research briefs and competitive analysis drafts.',
    actionLabel: 'Open Task Queue',
    ownerAgentId: 'sarah',
  },
  {
    id: 'obj_sarah_chair',
    type: 'chair',
    name: 'Research Ergonomic Chair',
    room: 'Research Dept',
    tileX: 5,
    tileY: 9,
    width: 1,
    height: 1,
    description: "Sarah's workstation seat.",
    actionLabel: 'Inspect Seat',
    ownerAgentId: 'sarah',
  },
  {
    id: 'obj_research_plant',
    type: 'plant',
    name: 'Monstera Plant',
    room: 'Research Dept',
    tileX: 11,
    tileY: 3,
    width: 1,
    height: 1,
    description: 'Keeps the Research Department calm and oxygenated.',
    actionLabel: 'Admire Plant',
  },

  // CEO Office
  {
    id: 'obj_ceo_bookshelf',
    type: 'bookshelf',
    name: 'Executive Library',
    room: 'CEO Office',
    tileX: 15,
    tileY: 2,
    width: 3,
    height: 1,
    description: 'Company strategy archives and compiled executive reports.',
    actionLabel: 'Open Reports Archive',
  },
  {
    id: 'obj_ceo_desk',
    type: 'desk',
    name: 'Director Executive Desk',
    room: 'CEO Office',
    tileX: 19,
    tileY: 4,
    width: 3,
    height: 1,
    description: 'Command center for managing company tasks, projects, and reports.',
    actionLabel: 'Open Task Dashboard',
  },
  {
    id: 'obj_ceo_pc',
    type: 'computer',
    name: 'Director Workstation',
    room: 'CEO Office',
    tileX: 20,
    tileY: 4,
    width: 1,
    height: 1,
    description: 'Executive command terminal connected to all five autonomous agents.',
    actionLabel: 'Manage Projects',
  },
  {
    id: 'obj_ceo_sofa',
    type: 'sofa',
    name: 'Executive Lounge Sofa',
    room: 'CEO Office',
    tileX: 23,
    tileY: 2,
    width: 3,
    height: 1,
    description: 'Quiet seating for executive reviews and 1-on-1 check-ins.',
    actionLabel: 'Take a Moment',
  },
  {
    id: 'obj_ceo_plant',
    type: 'plant',
    name: 'Fiddle-Leaf Fig',
    room: 'CEO Office',
    tileX: 25,
    tileY: 8,
    width: 1,
    height: 1,
    description: 'Lush indoor greenery beside the CEO office doorway.',
    actionLabel: 'Admire Plant',
  },

  // Meeting Room
  {
    id: 'obj_meeting_whiteboard',
    type: 'whiteboard',
    name: 'Conference Presentation Board',
    room: 'Meeting Room',
    tileX: 31,
    tileY: 1,
    width: 5,
    height: 1,
    description: 'Displays current meeting agenda, sprint priorities, and team decisions.',
    actionLabel: 'Open Meeting Room',
  },
  {
    id: 'obj_meeting_table',
    type: 'meeting_table',
    name: 'Executive Conference Table',
    room: 'Meeting Room',
    tileX: 32,
    tileY: 7,
    width: 3,
    height: 5,
    description: 'Central conference table where Michael and the team gather for live meetings.',
    actionLabel: 'Start or View Meeting',
  },
  {
    id: 'obj_meeting_plant',
    type: 'plant',
    name: 'Snake Plant',
    room: 'Meeting Room',
    tileX: 37,
    tileY: 3,
    width: 1,
    height: 1,
    description: 'Architectural greenery framing the conference room.',
    actionLabel: 'Admire Plant',
  },

  // Reception Area
  {
    id: 'obj_reception_desk',
    type: 'reception_desk',
    name: 'Front Reception Desk',
    room: 'Reception Area',
    tileX: 5,
    tileY: 23,
    width: 4,
    height: 1,
    description: "Alex's front desk for scheduling, visitor reception, and routing executive instructions.",
    actionLabel: 'Talk to Alex',
    ownerAgentId: 'alex',
  },
  {
    id: 'obj_reception_pc',
    type: 'computer',
    name: 'Reception Console',
    room: 'Reception Area',
    tileX: 7,
    tileY: 23,
    width: 1,
    height: 1,
    description: 'Executive calendar and company communication hub.',
    actionLabel: 'View Activity Logs',
    ownerAgentId: 'alex',
  },
  {
    id: 'obj_reception_sofa',
    type: 'sofa',
    name: 'Lobby Waiting Sofa',
    room: 'Reception Area',
    tileX: 2,
    tileY: 19,
    width: 3,
    height: 1,
    description: 'Cozy seating for guests and short coffee breaks.',
    actionLabel: 'Rest Briefly',
  },
  {
    id: 'obj_reception_plant',
    type: 'plant',
    name: 'Olive Tree Pot',
    room: 'Reception Area',
    tileX: 2,
    tileY: 26,
    width: 1,
    height: 1,
    description: 'Welcoming greenery by the front entrance.',
    actionLabel: 'Admire Plant',
  },
  {
    id: 'obj_main_door',
    type: 'door',
    name: 'Main Office Entrance',
    room: 'Reception Area',
    tileX: 6,
    tileY: 29,
    width: 2,
    height: 1,
    description: 'Glass double-doors leading into AI Virtual Office.',
    actionLabel: 'Inspect Entrance',
  },

  // Main Workspace (Michael, David, Emma)
  {
    id: 'obj_michael_desk',
    type: 'desk',
    name: "Michael's PM Desk",
    room: 'Main Workspace',
    tileX: 18,
    tileY: 12,
    width: 3,
    height: 1,
    description: 'Project Manager coordination station tracking company roadmaps and cross-team handoffs.',
    actionLabel: 'Talk to Michael',
    ownerAgentId: 'michael',
  },
  {
    id: 'obj_michael_pc',
    type: 'computer',
    name: 'PM Operations Monitor',
    room: 'Main Workspace',
    tileX: 19,
    tileY: 12,
    width: 1,
    height: 1,
    description: 'Real-time multi-agent orchestration tracker.',
    actionLabel: 'View Projects',
    ownerAgentId: 'michael',
  },
  {
    id: 'obj_david_desk',
    type: 'desk',
    name: "David's Engineering Desk",
    room: 'Main Workspace',
    tileX: 15,
    tileY: 17,
    width: 3,
    height: 1,
    description: 'Software Developer workstation with mechanical keyboard and code monitor.',
    actionLabel: 'Talk to David',
    ownerAgentId: 'david',
  },
  {
    id: 'obj_david_pc',
    type: 'computer',
    name: 'Dev Workstation',
    room: 'Main Workspace',
    tileX: 16,
    tileY: 17,
    width: 1,
    height: 1,
    description: 'Displays code drafts, architecture blueprints, and bug investigations.',
    actionLabel: 'View Tasks',
    ownerAgentId: 'david',
  },
  {
    id: 'obj_emma_desk',
    type: 'desk',
    name: "Emma's Marketing Desk",
    room: 'Main Workspace',
    tileX: 22,
    tileY: 17,
    width: 3,
    height: 1,
    description: 'Marketing & Growth workspace for campaign strategy and audience analysis.',
    actionLabel: 'Talk to Emma',
    ownerAgentId: 'emma',
  },
  {
    id: 'obj_emma_pc',
    type: 'computer',
    name: 'Growth Analytics Monitor',
    room: 'Main Workspace',
    tileX: 23,
    tileY: 17,
    width: 1,
    height: 1,
    description: 'Brand messaging, campaign playbooks, and competitor decks.',
    actionLabel: 'View Reports',
    ownerAgentId: 'emma',
  },
  {
    id: 'obj_workspace_bookshelf',
    type: 'bookshelf',
    name: 'Team Reference Shelf',
    room: 'Main Workspace',
    tileX: 15,
    tileY: 25,
    width: 3,
    height: 1,
    description: 'Shared engineering handbooks, design playbooks, and archived deliverables.',
    actionLabel: 'Inspect Memories',
  },
  {
    id: 'obj_workspace_whiteboard',
    type: 'whiteboard',
    name: 'Sprint Kanban Board',
    room: 'Main Workspace',
    tileX: 21,
    tileY: 25,
    width: 4,
    height: 1,
    description: 'Live view of pending, active, and completed team tasks.',
    actionLabel: 'Open Task Board',
  },
  {
    id: 'obj_workspace_plant',
    type: 'plant',
    name: 'Studio Palm',
    room: 'Main Workspace',
    tileX: 25,
    tileY: 12,
    width: 1,
    height: 1,
    description: 'Adds warmth to the central studio workspace.',
    actionLabel: 'Admire Plant',
  },

  // Pantry
  {
    id: 'obj_coffee_machine',
    type: 'coffee_machine',
    name: 'Artisan Espresso Machine',
    room: 'Pantry',
    tileX: 30,
    tileY: 19,
    width: 2,
    height: 1,
    description: 'Fresh pour-over and espresso station keeping the team energized.',
    actionLabel: 'Brew Fresh Coffee',
  },
  {
    id: 'obj_water_dispenser',
    type: 'water_dispenser',
    name: 'Cold Water Dispenser',
    room: 'Pantry',
    tileX: 33,
    tileY: 19,
    width: 1,
    height: 1,
    description: 'Chilled spring water dispenser in the break lounge.',
    actionLabel: 'Get Water',
  },
  {
    id: 'obj_pantry_sofa',
    type: 'sofa',
    name: 'Pantry Break Sofa',
    room: 'Pantry',
    tileX: 34,
    tileY: 25,
    width: 3,
    height: 1,
    description: 'Relaxed corner sofa for informal team chats.',
    actionLabel: 'Take a Break',
  },
  {
    id: 'obj_pantry_plant',
    type: 'plant',
    name: 'Herb Planter',
    room: 'Pantry',
    tileX: 37,
    tileY: 19,
    width: 1,
    height: 1,
    description: 'Fresh mint and rosemary beside the coffee bar.',
    actionLabel: 'Admire Plant',
  },
];

// Cozy idle waypoints where Idle AI employees can occasionally stroll
export const IDLE_WAYPOINTS: Array<{ x: number; y: number; label: string }> = [
  { x: 31, y: 21, label: 'Grabbing espresso in the Pantry' },
  { x: 33, y: 21, label: 'Refilling water in the Pantry' },
  { x: 35, y: 24, label: 'Taking a short break in the Pantry' },
  { x: 4, y: 20, label: 'Checking in near Reception' },
  { x: 18, y: 22, label: 'Stretching legs in Main Workspace' },
  { x: 8, y: 4, label: 'Reviewing notes in Research Dept' },
];

export interface OfficeGridData {
  floors: FloorType[][];
  solid: boolean[][];
}

let cachedGrid: OfficeGridData | null = null;

export function getOfficeGrid(): OfficeGridData {
  if (cachedGrid) return cachedGrid;

  const floors: FloorType[][] = Array.from({ length: MAP_ROWS }, () =>
    Array.from({ length: MAP_COLS }, () => 'wood_main' as FloorType)
  );
  const solid: boolean[][] = Array.from({ length: MAP_ROWS }, () =>
    Array.from({ length: MAP_COLS }, () => false)
  );

  // Fill room floors
  for (let y = 0; y < MAP_ROWS; y++) {
    for (let x = 0; x < MAP_COLS; x++) {
      if (x <= 12 && y <= 15) {
        floors[y][x] = 'tile_research';
      } else if (x >= 14 && x <= 26 && y <= 9) {
        floors[y][x] = 'wood_ceo';
      } else if (x >= 28 && y <= 15) {
        floors[y][x] = 'wood_main';
      } else if (x <= 12 && y >= 17) {
        floors[y][x] = 'wood_reception';
      } else if (x >= 28 && y >= 17) {
        floors[y][x] = (x + y) % 2 === 0 ? 'tile_pantry_a' : 'tile_pantry_b';
      } else {
        floors[y][x] = 'wood_main';
      }
    }
  }

  // Rugs & Carpets
  for (let y = 3; y <= 7; y++) {
    for (let x = 18; x <= 23; x++) floors[y][x] = 'carpet_ceo';
  }
  for (let y = 5; y <= 13; y++) {
    for (let x = 30; x <= 36; x++) floors[y][x] = 'carpet_meeting';
  }
  for (let y = 25; y <= 27; y++) {
    for (let x = 5; x <= 8; x++) floors[y][x] = 'carpet_reception';
  }

  const setWall = (x: number, y: number, glass = false) => {
    if (x < 0 || x >= MAP_COLS || y < 0 || y >= MAP_ROWS) return;
    floors[y][x] = glass ? 'wall_glass' : 'wall';
    solid[y][x] = true;
  };

  // Outer perimeter walls
  for (let x = 0; x < MAP_COLS; x++) {
    setWall(x, 0, false);
    setWall(x, MAP_ROWS - 1, false);
  }
  for (let y = 0; y < MAP_ROWS; y++) {
    setWall(0, y, false);
    setWall(MAP_COLS - 1, y, false);
  }

  // South main entrance glass door
  floors[MAP_ROWS - 1][6] = 'door_floor';
  floors[MAP_ROWS - 1][7] = 'door_floor';
  solid[MAP_ROWS - 1][6] = true;
  solid[MAP_ROWS - 1][7] = true;

  // Vertical partition x = 13 (Research / Reception left vs CEO / Main Workspace center)
  for (let y = 1; y < MAP_ROWS - 1; y++) {
    // Doorways: Research->Workspace (y=12..14), Reception->Workspace (y=21..23)
    if ((y >= 12 && y <= 14) || (y >= 21 && y <= 23)) {
      floors[y][13] = 'door_floor';
      solid[y][13] = false;
    } else {
      setWall(13, y, y >= 2 && y <= 8);
    }
  }

  // Vertical partition x = 27 (CEO / Workspace center vs Meeting / Pantry right)
  for (let y = 1; y < MAP_ROWS - 1; y++) {
    // Doorways: Workspace->Meeting (y=12..14), Workspace->Pantry (y=21..23)
    if ((y >= 12 && y <= 14) || (y >= 21 && y <= 23)) {
      floors[y][27] = 'door_floor';
      solid[y][27] = false;
    } else {
      setWall(27, y, y >= 3 && y <= 11);
    }
  }

  // Horizontal partition y = 16 between Research & Reception (x = 1..12)
  for (let x = 1; x <= 12; x++) {
    if (x >= 5 && x <= 7) {
      floors[16][x] = 'door_floor';
      solid[16][x] = false;
    } else {
      setWall(x, 16, false);
    }
  }

  // Horizontal partition y = 10 between CEO Office & Main Workspace (x = 14..26)
  for (let x = 14; x <= 26; x++) {
    if (x >= 19 && x <= 21) {
      floors[10][x] = 'door_floor';
      solid[10][x] = false;
    } else {
      setWall(x, 10, x >= 15 && x <= 18);
    }
  }

  // Horizontal partition y = 16 between Meeting Room & Pantry (x = 28..38)
  for (let x = 28; x <= 38; x++) {
    if (x >= 32 && x <= 34) {
      floors[16][x] = 'door_floor';
      solid[16][x] = false;
    } else {
      setWall(x, 16, false);
    }
  }

  // Mark solid furniture footprints (chairs stay walkable so characters can sit!)
  for (const obj of OFFICE_OBJECTS) {
    if (obj.type === 'chair' || obj.type === 'door') continue;
    for (let dy = 0; dy < obj.height; dy++) {
      for (let dx = 0; dx < obj.width; dx++) {
        const tx = obj.tileX + dx;
        const ty = obj.tileY + dy;
        if (tx >= 0 && tx < MAP_COLS && ty >= 0 && ty < MAP_ROWS) {
          solid[ty][tx] = true;
        }
      }
    }
  }

  cachedGrid = { floors, solid };
  return cachedGrid;
}

// Fast BFS grid pathfinder for smooth autonomous NPC navigation
export function findTilePath(
  startX: number,
  startY: number,
  goalX: number,
  goalY: number
): Array<{ x: number; y: number }> {
  const { solid } = getOfficeGrid();
  const sx = Math.max(1, Math.min(MAP_COLS - 2, Math.round(startX)));
  const sy = Math.max(1, Math.min(MAP_ROWS - 2, Math.round(startY)));
  let gx = Math.max(1, Math.min(MAP_COLS - 2, Math.round(goalX)));
  let gy = Math.max(1, Math.min(MAP_ROWS - 2, Math.round(goalY)));

  if (sx === gx && sy === gy) return [];

  // If goal tile is solid, find nearest adjacent walkable tile
  if (solid[gy][gx]) {
    const dirs = [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ];
    for (const [dx, dy] of dirs) {
      const nx = gx + dx;
      const ny = gy + dy;
      if (nx > 0 && nx < MAP_COLS - 1 && ny > 0 && ny < MAP_ROWS - 1 && !solid[ny][nx]) {
        gx = nx;
        gy = ny;
        break;
      }
    }
  }

  const visited = new Uint8Array(MAP_COLS * MAP_ROWS);
  const parent = new Int32Array(MAP_COLS * MAP_ROWS).fill(-1);
  const queue: number[] = [];

  const startIdx = sy * MAP_COLS + sx;
  const goalIdx = gy * MAP_COLS + gx;
  visited[startIdx] = 1;
  queue.push(startIdx);

  const offsets = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let found = false;
  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    if (curr === goalIdx) {
      found = true;
      break;
    }
    const cx = curr % MAP_COLS;
    const cy = Math.floor(curr / MAP_COLS);

    for (const [dx, dy] of offsets) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx <= 0 || nx >= MAP_COLS - 1 || ny <= 0 || ny >= MAP_ROWS - 1) continue;
      if (solid[ny][nx]) continue;
      const nIdx = ny * MAP_COLS + nx;
      if (visited[nIdx]) continue;
      visited[nIdx] = 1;
      parent[nIdx] = curr;
      queue.push(nIdx);
    }
  }

  if (!found) return [];

  const path: Array<{ x: number; y: number }> = [];
  let cur = goalIdx;
  while (cur !== startIdx && cur !== -1) {
    path.push({ x: cur % MAP_COLS, y: Math.floor(cur / MAP_COLS) });
    cur = parent[cur];
  }
  path.reverse();
  return path;
}
