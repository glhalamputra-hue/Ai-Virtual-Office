import React, { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Compass } from 'lucide-react';
import { DIRECTOR_META, getVisualMeta } from '../data/employees';
import { soundFX } from '../lib/sound';
import type { Employee, InteractiveObjectInfo, Task } from '../types/office';
import {
  findTilePath,
  getOfficeGrid,
  IDLE_WAYPOINTS,
  MAP_COLS,
  MAP_ROWS,
  OFFICE_OBJECTS,
  ROOM_ZONES,
  TILE_SIZE,
} from './officeMap';
import { drawFloorTile, drawOfficeObject, drawPixelCharacter } from './pixelSprites';

interface OfficeCanvasProps {
  employees: Employee[];
  tasks: Task[];
  selectedEmployeeId: string | null;
  focusEmployeeId: string | null;
  activeSpeechBubbles: Record<string, string>;
  onSelectEmployee: (employeeId: string) => void;
  onInteractObject: (obj: InteractiveObjectInfo) => void;
  onOpenMenu: () => void;
}

interface NpcRuntime {
  xPx: number;
  yPx: number;
  facing: 'up' | 'down' | 'left' | 'right';
  path: Array<{ x: number; y: number }>;
  targetKey: string;
  idleTimerMs: number;
}

export const OfficeCanvas: React.FC<OfficeCanvasProps> = ({
  employees,
  tasks,
  selectedEmployeeId,
  focusEmployeeId,
  activeSpeechBubbles,
  onSelectEmployee,
  onInteractObject,
  onOpenMenu,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(1.25);
  const zoomRef = useRef(1.25);
  const [nearbyPrompt, setNearbyPrompt] = useState<string | null>(null);

  // Latest props in refs for 60 FPS loop without tearing down canvas
  const employeesRef = useRef<Employee[]>(employees);
  const tasksRef = useRef<Task[]>(tasks);
  const selectedIdRef = useRef<string | null>(selectedEmployeeId);
  const speechRef = useRef<Record<string, string>>(activeSpeechBubbles);
  const callbacksRef = useRef({ onSelectEmployee, onInteractObject, onOpenMenu });

  useEffect(() => {
    employeesRef.current = employees;
  }, [employees]);

  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  useEffect(() => {
    selectedIdRef.current = selectedEmployeeId;
  }, [selectedEmployeeId]);

  useEffect(() => {
    speechRef.current = activeSpeechBubbles;
  }, [activeSpeechBubbles]);

  useEffect(() => {
    callbacksRef.current = { onSelectEmployee, onInteractObject, onOpenMenu };
  }, [onSelectEmployee, onInteractObject, onOpenMenu]);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  // Director & NPC mutable runtime state
  const directorRef = useRef({
    xPx: 20 * TILE_SIZE,
    yPx: 8 * TILE_SIZE,
    facing: 'down' as 'up' | 'down' | 'left' | 'right',
    isMoving: false,
    walkTarget: null as Array<{ x: number; y: number }> | null,
  });

  const cameraRef = useRef({
    x: 20 * TILE_SIZE,
    y: 12 * TILE_SIZE,
    overrideTarget: null as { x: number; y: number } | null,
  });

  const npcRuntimeRef = useRef<Record<string, NpcRuntime>>({});
  const hoveredObjIdRef = useRef<string | null>(null);
  const keysRef = useRef<Set<string>>(new Set());

  // Pan camera smoothly when Director selects an employee from sidebar
  useEffect(() => {
    if (!focusEmployeeId) return;
    const rt = npcRuntimeRef.current[focusEmployeeId];
    if (rt) {
      cameraRef.current.overrideTarget = { x: rt.xPx + 16, y: rt.yPx + 16 };
    } else {
      const emp = employeesRef.current.find((e) => e.id === focusEmployeeId);
      if (emp) {
        cameraRef.current.overrideTarget = { x: emp.deskX * TILE_SIZE + 16, y: emp.deskY * TILE_SIZE + 16 };
      }
    }
  }, [focusEmployeeId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { floors, solid } = getOfficeGrid();

    // Offscreen static floor cache for silky 60 FPS performance
    const floorCanvas = document.createElement('canvas');
    floorCanvas.width = MAP_COLS * TILE_SIZE;
    floorCanvas.height = MAP_ROWS * TILE_SIZE;
    const floorCtx = floorCanvas.getContext('2d');
    if (floorCtx) {
      floorCtx.imageSmoothingEnabled = false;
      for (let y = 0; y < MAP_ROWS; y++) {
        for (let x = 0; x < MAP_COLS; x++) {
          drawFloorTile(floorCtx, floors[y][x], x, y);
        }
      }
      // Subtle architectural room labels painted onto floors
      floorCtx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      floorCtx.textAlign = 'left';
      for (const zone of ROOM_ZONES) {
        const lx = zone.labelX * TILE_SIZE + 6;
        const ly = zone.labelY * TILE_SIZE - 10;
        const tw = Math.ceil(floorCtx.measureText(zone.name).width) + 12;
        floorCtx.fillStyle = 'rgba(18, 22, 32, 0.56)';
        floorCtx.fillRect(lx - 6, ly - 10, tw, 15);
        floorCtx.fillStyle = 'rgba(236, 239, 244, 0.88)';
        floorCtx.fillText(zone.name, lx, ly + 1);
      }
    }

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = container.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const isInputFocused = () => {
      const el = document.activeElement;
      if (!el) return false;
      const tag = el.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || (el as HTMLElement).isContentEditable;
    };

    const getNearestInteractable = ():
      | { kind: 'employee'; emp: Employee; dist: number }
      | { kind: 'object'; obj: InteractiveObjectInfo; dist: number }
      | null => {
      const d = directorRef.current;
      const dcx = d.xPx + 16;
      const dcy = d.yPx + 16;
      let bestEmp: { emp: Employee; dist: number } | null = null;
      for (const emp of employeesRef.current) {
        const rt = npcRuntimeRef.current[emp.id];
        const ex = (rt ? rt.xPx : emp.deskX * TILE_SIZE) + 16;
        const ey = (rt ? rt.yPx : emp.deskY * TILE_SIZE) + 16;
        const dist = Math.hypot(ex - dcx, ey - dcy);
        if (dist <= 62 && (!bestEmp || dist < bestEmp.dist)) {
          bestEmp = { emp, dist };
        }
      }
      if (bestEmp) return { kind: 'employee', ...bestEmp };

      let bestObj: { obj: InteractiveObjectInfo; dist: number } | null = null;
      for (const obj of OFFICE_OBJECTS) {
        const ox = (obj.tileX + obj.width / 2) * TILE_SIZE;
        const oy = (obj.tileY + obj.height / 2) * TILE_SIZE;
        const dist = Math.hypot(ox - dcx, oy - dcy);
        const reach = Math.max(54, Math.max(obj.width, obj.height) * 20 + 28);
        if (dist <= reach && (!bestObj || dist < bestObj.dist)) {
          bestObj = { obj, dist };
        }
      }
      if (bestObj) return { kind: 'object', ...bestObj };
      return null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isInputFocused()) return;
      const key = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        e.preventDefault();
        keysRef.current.add(key);
        directorRef.current.walkTarget = null;
        cameraRef.current.overrideTarget = null;
      } else if (key === 'e') {
        e.preventDefault();
        const target = getNearestInteractable();
        if (target?.kind === 'employee') {
          soundFX.playSelect();
          callbacksRef.current.onSelectEmployee(target.emp.id);
        } else if (target?.kind === 'object') {
          soundFX.playSelect();
          if (target.obj.ownerAgentId && (target.obj.type === 'desk' || target.obj.type === 'reception_desk')) {
            callbacksRef.current.onSelectEmployee(target.obj.ownerAgentId);
          } else {
            callbacksRef.current.onInteractObject(target.obj);
          }
        }
      } else if (key === 'escape') {
        callbacksRef.current.onOpenMenu();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const screenToWorld = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const z = zoomRef.current;
      const wx = cameraRef.current.x + (sx - rect.width / 2) / z;
      const wy = cameraRef.current.y + (sy - rect.height / 2) / z;
      return { wx, wy };
    };

    const onMouseMove = (e: MouseEvent) => {
      const { wx, wy } = screenToWorld(e.clientX, e.clientY);
      const tx = Math.floor(wx / TILE_SIZE);
      const ty = Math.floor(wy / TILE_SIZE);
      const obj = OFFICE_OBJECTS.find(
        (o) => tx >= o.tileX && tx < o.tileX + o.width && ty >= o.tileY && ty < o.tileY + o.height
      );
      hoveredObjIdRef.current = obj?.id ?? null;
    };

    const onClick = (e: MouseEvent) => {
      const { wx, wy } = screenToWorld(e.clientX, e.clientY);

      // 1. Check character click
      for (const emp of employeesRef.current) {
        const rt = npcRuntimeRef.current[emp.id];
        const ex = rt ? rt.xPx : emp.deskX * TILE_SIZE;
        const ey = rt ? rt.yPx : emp.deskY * TILE_SIZE;
        if (wx >= ex - 4 && wx <= ex + 36 && wy >= ey - 6 && wy <= ey + 36) {
          soundFX.playSelect();
          callbacksRef.current.onSelectEmployee(emp.id);
          return;
        }
      }

      // 2. Check interactive object click
      const tx = Math.floor(wx / TILE_SIZE);
      const ty = Math.floor(wy / TILE_SIZE);
      const obj = OFFICE_OBJECTS.find(
        (o) => tx >= o.tileX && tx < o.tileX + o.width && ty >= o.tileY && ty < o.tileY + o.height
      );
      if (obj) {
        soundFX.playSelect();
        if (obj.ownerAgentId && (obj.type === 'desk' || obj.type === 'reception_desk')) {
          callbacksRef.current.onSelectEmployee(obj.ownerAgentId);
        } else {
          callbacksRef.current.onInteractObject(obj);
        }
        return;
      }

      // 3. Otherwise click-to-walk for Director
      if (tx > 0 && tx < MAP_COLS - 1 && ty > 0 && ty < MAP_ROWS - 1 && !solid[ty][tx]) {
        const d = directorRef.current;
        const path = findTilePath(Math.round(d.xPx / TILE_SIZE), Math.round(d.yPx / TILE_SIZE), tx, ty);
        if (path.length > 0) {
          d.walkTarget = path;
          cameraRef.current.overrideTarget = null;
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      setZoom((prev) => Math.max(0.75, Math.min(1.9, Number((prev + delta).toFixed(2)))));
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('click', onClick);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    const canWalkBox = (xPx: number, yPx: number) => {
      // Compact foot hitbox inside 32x32 sprite
      const points = [
        [xPx + 8, yPx + 14],
        [xPx + 23, yPx + 14],
        [xPx + 8, yPx + 28],
        [xPx + 23, yPx + 28],
      ];
      for (const [px, py] of points) {
        const tx = Math.floor(px / TILE_SIZE);
        const ty = Math.floor(py / TILE_SIZE);
        if (tx < 0 || tx >= MAP_COLS || ty < 0 || ty >= MAP_ROWS || solid[ty][tx]) {
          return false;
        }
      }
      return true;
    };

    let rafId = 0;
    let lastTime = performance.now();
    let promptTick = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // --- 1. Update Director Movement ---
      const d = directorRef.current;
      const keys = keysRef.current;
      let vx = 0;
      let vy = 0;
      if (keys.has('w') || keys.has('arrowup')) vy -= 1;
      if (keys.has('s') || keys.has('arrowdown')) vy += 1;
      if (keys.has('a') || keys.has('arrowleft')) vx -= 1;
      if (keys.has('d') || keys.has('arrowright')) vx += 1;

      const speed = 152;
      if (vx !== 0 || vy !== 0) {
        const len = Math.hypot(vx, vy);
        const dx = (vx / len) * speed * dt;
        const dy = (vy / len) * speed * dt;
        if (canWalkBox(d.xPx + dx, d.yPx)) d.xPx += dx;
        if (canWalkBox(d.xPx, d.yPx + dy)) d.yPx += dy;
        if (Math.abs(vx) >= Math.abs(vy)) {
          d.facing = vx > 0 ? 'right' : 'left';
        } else {
          d.facing = vy > 0 ? 'down' : 'up';
        }
        d.isMoving = true;
      } else if (d.walkTarget && d.walkTarget.length > 0) {
        const nextTile = d.walkTarget[0];
        const txPx = nextTile.x * TILE_SIZE;
        const tyPx = nextTile.y * TILE_SIZE;
        const dx = txPx - d.xPx;
        const dy = tyPx - d.yPx;
        const dist = Math.hypot(dx, dy);
        if (dist <= 3) {
          d.xPx = txPx;
          d.yPx = tyPx;
          d.walkTarget.shift();
          d.isMoving = d.walkTarget.length > 0;
        } else {
          const step = Math.min(dist, speed * dt);
          d.xPx += (dx / dist) * step;
          d.yPx += (dy / dist) * step;
          d.facing = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
          d.isMoving = true;
        }
      } else {
        d.isMoving = false;
      }

      // --- 2. Update Autonomous NPC Pathfinding & Behavior ---
      const npcSpeed = 88;
      for (const emp of employeesRef.current) {
        const visual = getVisualMeta(emp.id);
        let rt = npcRuntimeRef.current[emp.id];
        if (!rt) {
          rt = {
            xPx: emp.deskX * TILE_SIZE,
            yPx: emp.deskY * TILE_SIZE,
            facing: visual.workFacing,
            path: [],
            targetKey: 'desk',
            idleTimerMs: 6000 + Math.random() * 9000,
          };
          npcRuntimeRef.current[emp.id] = rt;
        }

        // Determine desired target based on REAL employee state
        let desiredKey = 'desk';
        let goalX = emp.deskX;
        let goalY = emp.deskY;
        let arriveFacing: 'up' | 'down' | 'left' | 'right' = visual.workFacing;

        if (emp.state === 'Meeting') {
          desiredKey = 'meeting';
          goalX = visual.meetingSeat.x;
          goalY = visual.meetingSeat.y;
          arriveFacing = visual.meetingSeat.facing;
        } else if (emp.state === 'Working' || emp.state === 'Thinking' || emp.state === 'Waiting') {
          desiredKey = 'desk';
          goalX = emp.deskX;
          goalY = emp.deskY;
          arriveFacing = visual.workFacing;
        } else if (emp.state === 'Idle') {
          // Occasional cozy stroll when idle
          rt.idleTimerMs -= dt * 1000;
          if (rt.idleTimerMs <= 0 && rt.path.length === 0) {
            rt.idleTimerMs = 11000 + Math.random() * 14000;
            if (rt.targetKey === 'desk') {
              const wp = IDLE_WAYPOINTS[Math.floor(Math.random() * IDLE_WAYPOINTS.length)];
              const newPath = findTilePath(Math.round(rt.xPx / TILE_SIZE), Math.round(rt.yPx / TILE_SIZE), wp.x, wp.y);
              if (newPath.length > 0) {
                rt.path = newPath;
                rt.targetKey = `stroll_${wp.x}_${wp.y}`;
              }
            } else {
              const backPath = findTilePath(
                Math.round(rt.xPx / TILE_SIZE),
                Math.round(rt.yPx / TILE_SIZE),
                emp.deskX,
                emp.deskY
              );
              rt.path = backPath;
              rt.targetKey = 'desk';
            }
          }
          desiredKey = rt.targetKey;
        }

        // Re-route immediately if task/meeting requires a different station
        if (emp.state !== 'Idle' && rt.targetKey !== desiredKey) {
          rt.targetKey = desiredKey;
          rt.path = findTilePath(Math.round(rt.xPx / TILE_SIZE), Math.round(rt.yPx / TILE_SIZE), goalX, goalY);
        }

        // Step along active path
        if (rt.path.length > 0) {
          const next = rt.path[0];
          const txPx = next.x * TILE_SIZE;
          const tyPx = next.y * TILE_SIZE;
          const dx = txPx - rt.xPx;
          const dy = tyPx - rt.yPx;
          const dist = Math.hypot(dx, dy);
          if (dist <= 2.5) {
            rt.xPx = txPx;
            rt.yPx = tyPx;
            rt.path.shift();
            if (rt.path.length === 0) {
              rt.facing = arriveFacing;
            }
          } else {
            const step = Math.min(dist, npcSpeed * dt);
            rt.xPx += (dx / dist) * step;
            rt.yPx += (dy / dist) * step;
            rt.facing = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
          }
        } else if (emp.state === 'Talking') {
          // Turn to face Director when talking
          const dx = d.xPx - rt.xPx;
          const dy = d.yPx - rt.yPx;
          rt.facing = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
        }
      }

      // --- 3. Smooth Camera Follow with Map Bounds Clamping ---
      const dpr = window.devicePixelRatio || 1;
      const viewW = canvas.width / dpr;
      const viewH = canvas.height / dpr;
      const z = zoomRef.current;
      const worldW = MAP_COLS * TILE_SIZE;
      const worldH = MAP_ROWS * TILE_SIZE;

      const targetX = cameraRef.current.overrideTarget?.x ?? d.xPx + 16;
      const targetY = cameraRef.current.overrideTarget?.y ?? d.yPx + 16;
      cameraRef.current.x += (targetX - cameraRef.current.x) * Math.min(1, dt * 7);
      cameraRef.current.y += (targetY - cameraRef.current.y) * Math.min(1, dt * 7);

      const halfW = viewW / (2 * z);
      const halfH = viewH / (2 * z);
      const clampedX =
        halfW * 2 >= worldW ? worldW / 2 : Math.max(halfW, Math.min(worldW - halfW, cameraRef.current.x));
      const clampedY =
        halfH * 2 >= worldH ? worldH / 2 : Math.max(halfH, Math.min(worldH - halfH, cameraRef.current.y));

      // --- 4. Render World ---
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#121620';
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.translate(Math.round(viewW / 2 - clampedX * z), Math.round(viewH / 2 - clampedY * z));
      ctx.scale(z, z);

      // Draw cached floor & walls
      ctx.drawImage(floorCanvas, 0, 0);

      // Build depth-sorted draw queue (furniture + characters by Y baseline)
      type RenderItem = { sortY: number; draw: () => void };
      const renderQueue: RenderItem[] = [];

      const workingAgentIds = new Set(
        employeesRef.current.filter((e) => e.state === 'Working' || e.state === 'Thinking').map((e) => e.id)
      );

      for (const obj of OFFICE_OBJECTS) {
        const sortY =
          obj.type === 'whiteboard' || obj.type === 'chair'
            ? obj.tileY * TILE_SIZE
            : (obj.tileY + obj.height) * TILE_SIZE;
        const isWorkingDesk = Boolean(obj.ownerAgentId && workingAgentIds.has(obj.ownerAgentId));
        renderQueue.push({
          sortY,
          draw: () => drawOfficeObject(ctx, obj, now, hoveredObjIdRef.current === obj.id, isWorkingDesk),
        });
      }

      // Queue AI employees
      for (const emp of employeesRef.current) {
        const rt = npcRuntimeRef.current[emp.id];
        const xPx = rt ? rt.xPx : emp.deskX * TILE_SIZE;
        const yPx = rt ? rt.yPx : emp.deskY * TILE_SIZE;
        const moving = Boolean(rt && rt.path.length > 0);
        const activeTask = tasksRef.current.find((t) => t.id === emp.currentTaskId);
        // Never show Working animation unless actively working on a task
        const visualState = moving ? 'Walking' : emp.state === 'Working' && !activeTask ? 'Idle' : emp.state;

        renderQueue.push({
          sortY: yPx + 28,
          draw: () =>
            drawPixelCharacter(ctx, {
              xPx,
              yPx,
              name: emp.name,
              role: emp.position,
              visual: getVisualMeta(emp.id),
              facing: rt?.facing ?? 'down',
              state: visualState,
              isMoving: moving,
              isSelected: selectedIdRef.current === emp.id,
              timeMs: now,
              progress: activeTask?.progress ?? 45,
              speechText: speechRef.current[emp.id],
            }),
        });
      }

      // Queue Director (player)
      renderQueue.push({
        sortY: d.yPx + 28,
        draw: () =>
          drawPixelCharacter(ctx, {
            xPx: d.xPx,
            yPx: d.yPx,
            name: 'Director',
            role: 'CEO',
            visual: DIRECTOR_META,
            facing: d.facing,
            state: 'Director',
            isMoving: d.isMoving,
            isSelected: false,
            timeMs: now,
          }),
      });

      renderQueue.sort((a, b) => a.sortY - b.sortY);
      for (const item of renderQueue) {
        item.draw();
      }

      // In-world proximity [E] interaction hint
      const near = getNearestInteractable();
      if (near) {
        const hx =
          near.kind === 'employee'
            ? (npcRuntimeRef.current[near.emp.id]?.xPx ?? near.emp.deskX * TILE_SIZE) + 16
            : (near.obj.tileX + near.obj.width / 2) * TILE_SIZE;
        const hy =
          near.kind === 'employee'
            ? (npcRuntimeRef.current[near.emp.id]?.yPx ?? near.emp.deskY * TILE_SIZE) - 24
            : near.obj.tileY * TILE_SIZE - 12;
        const label =
          near.kind === 'employee' ? `[E] Talk to ${near.emp.name}` : `[E] ${near.obj.actionLabel}`;

        ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
        const lw = Math.ceil(ctx.measureText(label).width) + 14;
        ctx.fillStyle = 'rgba(18, 22, 32, 0.92)';
        ctx.fillRect(Math.round(hx - lw / 2), Math.round(hy - 12), lw, 18);
        ctx.strokeStyle = '#E5A93C';
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(hx - lw / 2) + 0.5, Math.round(hy - 12) + 0.5, lw - 1, 17);
        ctx.fillStyle = '#FFF5DF';
        ctx.textAlign = 'center';
        ctx.fillText(label, Math.round(hx), Math.round(hy));
      }

      ctx.restore();

      // Throttled prompt state update for bottom HUD
      promptTick += dt;
      if (promptTick > 0.25) {
        promptTick = 0;
        const nextPrompt = near
          ? near.kind === 'employee'
            ? `Press E to speak with ${near.emp.name} (${near.emp.position})`
            : `Press E — ${near.obj.name}: ${near.obj.actionLabel}`
          : null;
        setNearbyPrompt((prev) => (prev === nextPrompt ? prev : nextPrompt));
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('click', onClick);
      canvas.removeEventListener('wheel', onWheel);
    };
  }, []);

  const recenterOnDirector = () => {
    cameraRef.current.overrideTarget = null;
    soundFX.playSelect();
  };

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden bg-[#121620] select-none">
      <canvas ref={canvasRef} className="block h-full w-full cursor-pointer" />

      {/* Top-Right Compact Zoom & Camera Controls */}
      <div className="absolute top-3 right-3 flex items-center gap-1 rounded-lg border border-white/10 bg-[#191F2E]/90 p-1 backdrop-blur-sm">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
          className="flex h-8 w-8 items-center justify-center rounded-md text-[#CBD5E1] transition-colors hover:bg-white/10 hover:text-white"
          title="Zoom out"
          aria-label="Zoom out"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        <span className="min-w-[44px] text-center font-mono text-xs text-[#94A3B8] tabular-nums">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.9, Number((z + 0.15).toFixed(2))))}
          className="flex h-8 w-8 items-center justify-center rounded-md text-[#CBD5E1] transition-colors hover:bg-white/10 hover:text-white"
          title="Zoom in"
          aria-label="Zoom in"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        <div className="mx-0.5 h-4 w-px bg-white/10" />
        <button
          type="button"
          onClick={recenterOnDirector}
          className="flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-[#E5A93C] transition-colors hover:bg-white/10 whitespace-nowrap"
          title="Center camera on Director"
        >
          <Compass className="h-3.5 w-3.5" />
          <span>Center</span>
        </button>
      </div>

      {/* Bottom-Left Mini-Map */}
      <div className="pointer-events-none absolute bottom-3 left-3 hidden rounded-lg border border-white/10 bg-[#151A26]/90 p-2 sm:block">
        <div className="mb-1 flex items-center justify-between text-[10px] font-medium text-[#94A3B8]">
          <span>Floor Plan</span>
          <span className="font-mono tabular-nums">40x30</span>
        </div>
        <div className="relative h-[75px] w-[100px] overflow-hidden rounded border border-white/10 bg-[#21283B]">
          {ROOM_ZONES.map((z) => (
            <div
              key={z.id}
              className="absolute border border-white/10 bg-white/[0.04]"
              style={{
                left: `${(z.x / MAP_COLS) * 100}%`,
                top: `${(z.y / MAP_ROWS) * 100}%`,
                width: `${(z.w / MAP_COLS) * 100}%`,
                height: `${(z.h / MAP_ROWS) * 100}%`,
              }}
            />
          ))}
          {employees.map((emp) => {
            const rt = npcRuntimeRef.current[emp.id];
            const tx = rt ? rt.xPx / TILE_SIZE : emp.deskX;
            const ty = rt ? rt.yPx / TILE_SIZE : emp.deskY;
            const color = getVisualMeta(emp.id).accentColor;
            return (
              <div
                key={emp.id}
                className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{
                  left: `${(tx / MAP_COLS) * 100}%`,
                  top: `${(ty / MAP_ROWS) * 100}%`,
                  backgroundColor: color,
                }}
              />
            );
          })}
          <div
            className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#121620] bg-[#E5A93C]"
            style={{
              left: `${(directorRef.current.xPx / (MAP_COLS * TILE_SIZE)) * 100}%`,
              top: `${(directorRef.current.yPx / (MAP_ROWS * TILE_SIZE)) * 100}%`,
            }}
          />
        </div>
      </div>

      {/* Contextual Bottom-Center Interaction Hint */}
      {nearbyPrompt && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-lg border border-[#E5A93C]/40 bg-[#191F2E]/95 px-3.5 py-1.5 text-xs font-medium text-[#FFF3D6]">
          {nearbyPrompt}
        </div>
      )}
    </div>
  );
};
