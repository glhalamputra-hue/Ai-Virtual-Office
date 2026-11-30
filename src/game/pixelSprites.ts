import type { EmployeeVisualMeta } from '../data/employees';
import type { EmployeeState, InteractiveObjectInfo } from '../types/office';
import { TILE_SIZE, type FloorType } from './officeMap';

// Crisp procedural pixel-art tile & furniture renderer (32x32 grid)
export function drawFloorTile(ctx: CanvasRenderingContext2D, type: FloorType, x: number, y: number) {
  const px = x * TILE_SIZE;
  const py = y * TILE_SIZE;

  switch (type) {
    case 'wood_main': {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#D8B78E' : '#D2B086';
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      // Warm plank lines
      ctx.fillStyle = 'rgba(110, 74, 42, 0.16)';
      ctx.fillRect(px, py + 7, TILE_SIZE, 1);
      ctx.fillRect(px, py + 15, TILE_SIZE, 1);
      ctx.fillRect(px, py + 23, TILE_SIZE, 1);
      ctx.fillRect(px, py + 31, TILE_SIZE, 1);
      ctx.fillRect(px + ((y * 11) % 24) + 4, py, 1, 8);
      ctx.fillRect(px + ((y * 17 + 9) % 24) + 4, py + 16, 1, 8);
      break;
    }
    case 'wood_ceo': {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#9B6E4C' : '#946746';
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = 'rgba(48, 28, 16, 0.22)';
      ctx.fillRect(px, py + 10, TILE_SIZE, 1);
      ctx.fillRect(px, py + 21, TILE_SIZE, 1);
      ctx.fillRect(px, py + 31, TILE_SIZE, 1);
      break;
    }
    case 'wood_reception': {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#E3C8A4' : '#DDC09A';
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = 'rgba(130, 92, 54, 0.14)';
      ctx.fillRect(px, py + 15, TILE_SIZE, 1);
      ctx.fillRect(px, py + 31, TILE_SIZE, 1);
      break;
    }
    case 'tile_research': {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#C9D6D2' : '#C1CFCA';
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = 'rgba(54, 74, 70, 0.12)';
      ctx.fillRect(px, py + 31, TILE_SIZE, 1);
      ctx.fillRect(px + 31, py, 1, TILE_SIZE);
      break;
    }
    case 'tile_pantry_a': {
      ctx.fillStyle = '#EFE9DC';
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = 'rgba(120, 110, 96, 0.1)';
      ctx.fillRect(px, py + 31, TILE_SIZE, 1);
      break;
    }
    case 'tile_pantry_b': {
      ctx.fillStyle = '#D9E0D4';
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = 'rgba(100, 118, 102, 0.1)';
      ctx.fillRect(px, py + 31, TILE_SIZE, 1);
      break;
    }
    case 'carpet_ceo': {
      ctx.fillStyle = '#38465E';
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = 'rgba(229, 169, 60, 0.16)';
      ctx.fillRect(px + 2, py + 2, 2, 2);
      ctx.fillRect(px + 18, py + 18, 2, 2);
      break;
    }
    case 'carpet_meeting': {
      ctx.fillStyle = '#4A596E';
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.fillRect(px, py, TILE_SIZE, 2);
      ctx.fillRect(px, py + 16, TILE_SIZE, 2);
      break;
    }
    case 'carpet_reception': {
      ctx.fillStyle = '#B85D43';
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#D99457';
      ctx.fillRect(px + 3, py + 3, TILE_SIZE - 6, 2);
      ctx.fillRect(px + 3, py + TILE_SIZE - 5, TILE_SIZE - 6, 2);
      break;
    }
    case 'door_floor': {
      ctx.fillStyle = '#C9A87E';
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = 'rgba(92, 62, 34, 0.25)';
      ctx.fillRect(px + 2, py + 14, TILE_SIZE - 4, 4);
      break;
    }
    case 'wall': {
      // Top bevel + architectural wall facade
      ctx.fillStyle = '#2B3345';
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#3A455C';
      ctx.fillRect(px, py, TILE_SIZE, 8);
      ctx.fillStyle = '#53627D';
      ctx.fillRect(px, py + 8, TILE_SIZE, 2);
      ctx.fillStyle = '#1E2432';
      ctx.fillRect(px, py + 28, TILE_SIZE, 4);
      // Warm window highlight on north wall
      if (y === 0 && x % 4 === 2) {
        ctx.fillStyle = '#89C4E1';
        ctx.fillRect(px + 3, py + 11, TILE_SIZE - 6, 14);
        ctx.fillStyle = '#CBEAF7';
        ctx.fillRect(px + 5, py + 13, 6, 10);
        ctx.fillStyle = '#3A455C';
        ctx.fillRect(px + 15, py + 11, 2, 14);
      }
      break;
    }
    case 'wall_glass': {
      ctx.fillStyle = '#2B3345';
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#82BBD4';
      ctx.fillRect(px + 3, py + 6, TILE_SIZE - 6, 20);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(px + 6, py + 8, 4, 14);
      ctx.fillStyle = '#3A455C';
      ctx.fillRect(px, py, TILE_SIZE, 6);
      ctx.fillRect(px, py + 26, TILE_SIZE, 6);
      break;
    }
    default:
      ctx.fillStyle = '#191F2E';
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
  }
}

export function drawOfficeObject(
  ctx: CanvasRenderingContext2D,
  obj: InteractiveObjectInfo,
  timeMs: number,
  isHovered: boolean,
  isOwnerWorking: boolean
) {
  const px = obj.tileX * TILE_SIZE;
  const py = obj.tileY * TILE_SIZE;
  const w = obj.width * TILE_SIZE;
  const h = obj.height * TILE_SIZE;

  // Ground shadow
  if (obj.type !== 'whiteboard' && obj.type !== 'door') {
    ctx.fillStyle = 'rgba(18, 22, 32, 0.22)';
    ctx.fillRect(px + 3, py + h - 3, w - 2, 6);
  }

  switch (obj.type) {
    case 'desk': {
      // Modern oak wood desk
      ctx.fillStyle = '#7A5132';
      ctx.fillRect(px + 2, py + 4, w - 4, h - 6);
      ctx.fillStyle = '#A6734B';
      ctx.fillRect(px + 4, py + 4, w - 8, h - 12);
      // Legs & drawer accent
      ctx.fillStyle = '#4B3220';
      ctx.fillRect(px + 4, py + h - 8, 6, 6);
      ctx.fillRect(px + w - 10, py + h - 8, 6, 6);
      // Notepad on desk
      ctx.fillStyle = '#F5F0E1';
      ctx.fillRect(px + 10, py + 9, 10, 12);
      ctx.fillStyle = '#8B95A5';
      ctx.fillRect(px + 12, py + 12, 6, 1);
      ctx.fillRect(px + 12, py + 15, 6, 1);
      // Coffee mug
      ctx.fillStyle = '#E5A93C';
      ctx.fillRect(px + w - 18, py + 10, 6, 6);
      break;
    }
    case 'reception_desk': {
      ctx.fillStyle = '#53627A';
      ctx.fillRect(px + 2, py + 3, w - 4, h - 4);
      ctx.fillStyle = '#C99663';
      ctx.fillRect(px + 2, py + 3, w - 4, 10);
      ctx.fillStyle = '#E5A93C';
      ctx.fillRect(px + w / 2 - 14, py + 16, 28, 6);
      break;
    }
    case 'computer': {
      // Monitor base + glowing pixel screen
      ctx.fillStyle = '#1E2430';
      ctx.fillRect(px + 5, py + 4, 22, 15);
      const pulse = Math.sin(timeMs / 260) > 0;
      ctx.fillStyle = isOwnerWorking ? (pulse ? '#38BDF8' : '#22C55E') : '#3B4D6B';
      ctx.fillRect(px + 7, py + 6, 18, 11);
      // Code / text lines on monitor
      ctx.fillStyle = isOwnerWorking ? '#E0F2FE' : '#7C93B5';
      ctx.fillRect(px + 9, py + 8, 10, 2);
      ctx.fillRect(px + 9, py + 12, 13, 2);
      // Stand & keyboard
      ctx.fillStyle = '#333C4D';
      ctx.fillRect(px + 14, py + 19, 4, 4);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(px + 7, py + 24, 18, 5);
      break;
    }
    case 'chair': {
      ctx.fillStyle = '#2A3346';
      ctx.fillRect(px + 8, py + 8, 16, 16);
      ctx.fillStyle = '#3F4E6B';
      ctx.fillRect(px + 10, py + 10, 12, 10);
      ctx.fillStyle = '#1E2433';
      ctx.fillRect(px + 7, py + 10, 2, 10);
      ctx.fillRect(px + 23, py + 10, 2, 10);
      break;
    }
    case 'meeting_table': {
      // Large polished conference table
      ctx.fillStyle = '#5E3D26';
      ctx.fillRect(px + 4, py + 4, w - 8, h - 8);
      ctx.fillStyle = '#8F603D';
      ctx.fillRect(px + 8, py + 8, w - 16, h - 16);
      // Center table runner & laptops/notepads
      ctx.fillStyle = '#324259';
      ctx.fillRect(px + w / 2 - 8, py + 18, 16, h - 36);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(px + 14, py + 24, 10, 8);
      ctx.fillRect(px + w - 24, py + h - 36, 10, 8);
      // Meeting chairs around the table (visual only, seats walkable)
      const seats = [
        [px - 18, py + 36],
        [px - 18, py + 100],
        [px + w + 4, py + 36],
        [px + w + 4, py + 100],
        [px + w / 2 - 7, py - 18],
        [px + w / 2 - 7, py + h + 4],
      ];
      for (const [sx, sy] of seats) {
        ctx.fillStyle = '#2E3A4E';
        ctx.fillRect(sx, sy, 14, 14);
        ctx.fillStyle = '#475773';
        ctx.fillRect(sx + 2, sy + 2, 10, 10);
      }
      break;
    }
    case 'bookshelf': {
      ctx.fillStyle = '#5A3A24';
      ctx.fillRect(px + 2, py + 2, w - 4, h - 2);
      ctx.fillStyle = '#3B2516';
      ctx.fillRect(px + 5, py + 6, w - 10, 9);
      ctx.fillRect(px + 5, py + 18, w - 10, 9);
      const bookColors = ['#E5A93C', '#38BDF8', '#34D399', '#F87171', '#A78BFA', '#FBBF24'];
      for (let bx = px + 7; bx < px + w - 10; bx += 7) {
        ctx.fillStyle = bookColors[(bx / 7) % bookColors.length | 0];
        ctx.fillRect(bx, py + 7, 5, 8);
        ctx.fillStyle = bookColors[((bx / 7) + 2) % bookColors.length | 0];
        ctx.fillRect(bx, py + 19, 5, 8);
      }
      break;
    }
    case 'whiteboard': {
      ctx.fillStyle = '#475569';
      ctx.fillRect(px + 2, py + 6, w - 4, 22);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(px + 5, py + 9, w - 10, 16);
      // Colored sticky notes & roadmap bar
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(px + 10, py + 12, 8, 8);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(px + 22, py + 12, 8, 8);
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(px + 34, py + 12, 8, 8);
      ctx.fillStyle = '#64748B';
      ctx.fillRect(px + 48, py + 13, Math.max(12, w - 62), 2);
      ctx.fillRect(px + 48, py + 18, Math.max(8, w - 74), 2);
      break;
    }
    case 'sofa': {
      ctx.fillStyle = '#3D526E';
      ctx.fillRect(px + 2, py + 4, w - 4, h - 6);
      ctx.fillStyle = '#536D8F';
      ctx.fillRect(px + 6, py + 8, w - 12, h - 14);
      // Cushions
      ctx.fillStyle = '#2D3E54';
      const seg = Math.floor((w - 12) / 3);
      ctx.fillRect(px + 6 + seg, py + 8, 2, h - 14);
      ctx.fillRect(px + 6 + seg * 2, py + 8, 2, h - 14);
      // Accent throw pillow
      ctx.fillStyle = '#E5A93C';
      ctx.fillRect(px + 10, py + 10, 8, 8);
      break;
    }
    case 'coffee_machine': {
      // Counter
      ctx.fillStyle = '#64748B';
      ctx.fillRect(px + 2, py + 4, w - 4, h - 6);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(px + 2, py + 4, w - 4, 8);
      // Espresso machine unit
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(px + 8, py + 2, 22, 18);
      ctx.fillStyle = '#E5A93C';
      ctx.fillRect(px + 12, py + 6, 14, 4);
      // Carafe
      ctx.fillStyle = '#78350F';
      ctx.fillRect(px + 14, py + 13, 10, 6);
      // Rising pixel steam
      const steamOffset = Math.floor(timeMs / 350) % 4;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(px + 16, py - 2 - steamOffset, 2, 3);
      ctx.fillRect(px + 21, py - 4 - ((steamOffset + 2) % 4), 2, 3);
      // Cups stack
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(px + 40, py + 8, 7, 7);
      ctx.fillRect(px + 50, py + 8, 7, 7);
      break;
    }
    case 'water_dispenser': {
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(px + 7, py + 8, 18, 22);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(px + 9, py + 2, 14, 10);
      ctx.fillStyle = '#BAE6FD';
      ctx.fillRect(px + 11, py + 4, 4, 6);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(px + 11, py + 16, 3, 3);
      ctx.fillStyle = '#3B82F6';
      ctx.fillRect(px + 18, py + 16, 3, 3);
      break;
    }
    case 'plant': {
      // Terracotta pot
      ctx.fillStyle = '#B86443';
      ctx.fillRect(px + 9, py + 19, 14, 10);
      ctx.fillStyle = '#924D33';
      ctx.fillRect(px + 8, py + 17, 16, 3);
      // Foliage pixels
      ctx.fillStyle = '#2F6F4E';
      ctx.fillRect(px + 6, py + 6, 20, 12);
      ctx.fillStyle = '#489C6D';
      ctx.fillRect(px + 8, py + 4, 16, 10);
      ctx.fillStyle = '#6BCB8B';
      ctx.fillRect(px + 11, py + 6, 6, 5);
      break;
    }
    case 'door': {
      ctx.fillStyle = '#82BBD4';
      ctx.fillRect(px + 4, py + 10, w - 8, 12);
      ctx.fillStyle = '#E5A93C';
      ctx.fillRect(px + w / 2 - 4, py + 14, 2, 4);
      ctx.fillRect(px + w / 2 + 2, py + 14, 2, 4);
      break;
    }
  }

  if (isHovered) {
    ctx.strokeStyle = '#E5A93C';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 1, py + 1, w - 2, h - 2);
  }
}

export interface DrawCharacterParams {
  xPx: number;
  yPx: number;
  name: string;
  role: string;
  visual: EmployeeVisualMeta;
  facing: 'up' | 'down' | 'left' | 'right';
  state: EmployeeState | 'Director';
  isMoving: boolean;
  isSelected: boolean;
  timeMs: number;
  progress?: number;
  speechText?: string;
}

export function drawPixelCharacter(ctx: CanvasRenderingContext2D, p: DrawCharacterParams) {
  const { xPx, yPx, visual, facing, state, isMoving, isSelected, timeMs } = p;
  const cx = Math.round(xPx);
  const cy = Math.round(yPx);

  // Subtle animation offsets
  const walkFrame = isMoving ? Math.floor(timeMs / 150) % 4 : 0;
  const bobY = isMoving
    ? walkFrame % 2 === 1
      ? -2
      : 0
    : state === 'Working'
      ? Math.floor(timeMs / 240) % 2 === 0
        ? 0
        : -1
      : Math.sin(timeMs / 480 + cx) > 0.4
        ? -1
        : 0;

  // Selection ring under feet
  if (isSelected) {
    ctx.strokeStyle = '#E5A93C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx + 16, cy + 28, 13, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Contact shadow
  ctx.fillStyle = 'rgba(15, 20, 30, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx + 16, cy + 28, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs / Shoes
  const leftLegOffset = isMoving ? (walkFrame === 1 ? -2 : walkFrame === 3 ? 2 : 0) : 0;
  const rightLegOffset = -leftLegOffset;
  ctx.fillStyle = visual.pantsColor;
  ctx.fillRect(cx + 10, cy + 21 + leftLegOffset, 5, 7);
  ctx.fillRect(cx + 17, cy + 21 + rightLegOffset, 5, 7);
  ctx.fillStyle = '#14171F';
  ctx.fillRect(cx + 10, cy + 26 + leftLegOffset, 5, 2);
  ctx.fillRect(cx + 17, cy + 26 + rightLegOffset, 5, 2);

  // Torso / Outfit
  ctx.fillStyle = visual.shirtColor;
  ctx.fillRect(cx + 8, cy + 12 + bobY, 16, 10);
  // Collar highlight
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(cx + 13, cy + 12 + bobY, 6, 3);

  // Arms (animated when walking or typing/working)
  const typingShift = state === 'Working' ? (Math.floor(timeMs / 160) % 2 === 0 ? -1 : 1) : 0;
  ctx.fillStyle = visual.shirtColor;
  ctx.fillRect(cx + 5, cy + 13 + bobY + (isMoving ? rightLegOffset : typingShift), 3, 7);
  ctx.fillRect(cx + 24, cy + 13 + bobY + (isMoving ? leftLegOffset : -typingShift), 3, 7);
  // Hands
  ctx.fillStyle = visual.skinColor;
  ctx.fillRect(cx + 5, cy + 19 + bobY + (isMoving ? rightLegOffset : typingShift), 3, 2);
  ctx.fillRect(cx + 24, cy + 19 + bobY + (isMoving ? leftLegOffset : -typingShift), 3, 2);

  // Head
  ctx.fillStyle = visual.skinColor;
  ctx.fillRect(cx + 9, cy + 2 + bobY, 14, 11);

  // Hair
  ctx.fillStyle = visual.hairColor;
  ctx.fillRect(cx + 8, cy + 0 + bobY, 16, 5);
  if (facing === 'up') {
    ctx.fillRect(cx + 8, cy + 2 + bobY, 16, 9);
  } else {
    ctx.fillRect(cx + 8, cy + 2 + bobY, 2, 7);
    ctx.fillRect(cx + 22, cy + 2 + bobY, 2, 7);
  }

  // Face details when not facing up
  if (facing !== 'up') {
    const eyeShift = facing === 'left' ? -2 : facing === 'right' ? 2 : 0;
    ctx.fillStyle = '#1B1F2A';
    ctx.fillRect(cx + 12 + eyeShift, cy + 7 + bobY, 2, 2);
    ctx.fillRect(cx + 18 + eyeShift, cy + 7 + bobY, 2, 2);
    if (visual.hasGlasses) {
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + 10.5 + eyeShift, cy + 5.5 + bobY, 5, 5);
      ctx.strokeRect(cx + 16.5 + eyeShift, cy + 5.5 + bobY, 5, 5);
    }
  }

  // Headphones for David
  if (visual.hasHeadphones) {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(cx + 10, cy + 12 + bobY, 3, 3);
    ctx.fillRect(cx + 19, cy + 12 + bobY, 3, 3);
  }

  // Director crown-dot / badge subtle accent
  if (state === 'Director') {
    ctx.fillStyle = '#E5A93C';
    ctx.fillRect(cx + 14, cy - 4 + bobY, 4, 2);
  }

  // State status icon & bubble above character
  if (state === 'Thinking') {
    drawStatusBubble(ctx, cx + 16, cy - 10 + bobY, '#38BDF8', '.'.repeat((Math.floor(timeMs / 350) % 3) + 1));
  } else if (state === 'Working') {
    // Working mini progress bar
    const barW = 28;
    const bx = cx + 2;
    const by = cy - 10;
    ctx.fillStyle = 'rgba(18, 22, 32, 0.85)';
    ctx.fillRect(bx - 1, by - 1, barW + 2, 6);
    ctx.fillStyle = '#22C55E';
    const pct = Math.max(0.15, Math.min(1, (p.progress ?? 50) / 100));
    ctx.fillRect(bx, by, Math.round(barW * pct), 4);
  } else if (state === 'Meeting') {
    drawStatusBubble(ctx, cx + 16, cy - 10 + bobY, '#A78BFA', 'MTG');
  } else if (state === 'Talking') {
    drawStatusBubble(ctx, cx + 16, cy - 10 + bobY, '#E5A93C', '...');
  } else if (state === 'Error') {
    drawStatusBubble(ctx, cx + 16, cy - 10 + bobY, '#F43F5E', '!');
  }

  // Floating live speech bubble if active
  if (p.speechText) {
    const text = p.speechText.length > 36 ? p.speechText.slice(0, 35) + '…' : p.speechText;
    ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
    const tw = Math.ceil(ctx.measureText(text).width) + 12;
    const bx = Math.round(cx + 16 - tw / 2);
    const by = cy - 30;
    ctx.fillStyle = '#191F2E';
    ctx.fillRect(bx, by, tw, 18);
    ctx.strokeStyle = visual.accentColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, tw - 1, 17);
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.fillText(text, cx + 16, by + 12);
  }

  // Crisp Nameplate below feet
  ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
  const labelW = Math.ceil(ctx.measureText(p.name).width) + 10;
  ctx.fillStyle = state === 'Director' ? 'rgba(229, 169, 60, 0.92)' : 'rgba(18, 22, 32, 0.82)';
  ctx.fillRect(Math.round(cx + 16 - labelW / 2), cy + 31, labelW, 14);
  ctx.fillStyle = state === 'Director' ? '#121620' : '#ECEFF4';
  ctx.textAlign = 'center';
  ctx.fillText(p.name, cx + 16, cy + 41);
}

function drawStatusBubble(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  y: number,
  borderColor: string,
  text: string
) {
  ctx.font = '700 9px "JetBrains Mono", monospace';
  const w = Math.max(20, Math.ceil(ctx.measureText(text).width) + 10);
  const bx = Math.round(centerX - w / 2);
  ctx.fillStyle = '#141925';
  ctx.fillRect(bx, y - 10, w, 14);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bx + 0.5, y - 9.5, w - 1, 13);
  ctx.fillStyle = borderColor;
  ctx.textAlign = 'center';
  ctx.fillText(text, centerX, y);
}
