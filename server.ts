import 'dotenv/config';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { z } from 'zod';
import {
  executeAutonomousTask,
  generateMeetingTurn,
  planMultiAgentProject,
  runEmployeeChat,
  synthesizeProjectReport,
} from './server/aiOrchestrator.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Strict input schemas
const agentSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(80),
  position: z.string().min(1).max(80),
  department: z.string().min(1).max(80),
  personality: z.string().min(1).max(600),
  skills: z.array(z.string().max(100)).max(12),
  systemInstructions: z.string().min(1).max(2500),
});

const chatBodySchema = z.object({
  agent: agentSchema,
  directorMessage: z.string().min(1).max(4000),
  companyName: z.string().min(1).max(120),
  memories: z.array(z.object({ category: z.string().max(64), content: z.string().max(2000) })).max(12),
  activeTasks: z
    .array(
      z.object({
        id: z.string().max(128),
        title: z.string().max(200),
        status: z.string().max(40),
        progress: z.number().min(0).max(100),
      })
    )
    .max(20),
  recentMessages: z.array(z.object({ senderName: z.string().max(80), content: z.string().max(4000) })).max(20),
  teamDirectory: z.array(z.object({ id: z.string().max(64), name: z.string().max(80), position: z.string().max(80) })).max(10),
});

const planProjectSchema = z.object({
  title: z.string().min(1).max(180),
  brief: z.string().min(1).max(2500),
  companyName: z.string().min(1).max(120),
  teamDirectory: z
    .array(
      z.object({
        id: z.string().max(64),
        name: z.string().max(80),
        position: z.string().max(80),
        skills: z.array(z.string().max(100)).max(12),
      })
    )
    .max(10),
});

const executeTaskSchema = z.object({
  agent: agentSchema,
  companyName: z.string().min(1).max(120),
  taskTitle: z.string().min(1).max(200),
  taskDescription: z.string().min(1).max(2600),
  priority: z.string().max(32),
  memories: z.array(z.object({ category: z.string().max(64), content: z.string().max(2000) })).max(12),
  peerContext: z
    .array(
      z.object({
        agentName: z.string().max(80),
        taskTitle: z.string().max(200),
        excerpt: z.string().max(4000),
      })
    )
    .max(10),
});

const synthesizeProjectSchema = z.object({
  projectTitle: z.string().min(1).max(180),
  projectBrief: z.string().min(1).max(2500),
  companyName: z.string().min(1).max(120),
  completedSubtasks: z
    .array(
      z.object({
        agentName: z.string().max(80),
        role: z.string().max(80),
        title: z.string().max(200),
        output: z.string().max(20000),
      })
    )
    .min(1)
    .max(10),
});

const meetingTurnSchema = z.object({
  meetingTitle: z.string().min(1).max(180),
  agenda: z.string().min(1).max(2500),
  companyName: z.string().min(1).max(120),
  speaker: agentSchema,
  turnType: z.enum(['opening', 'report', 'opinion', 'question', 'response', 'closing']),
  transcript: z
    .array(
      z.object({
        speakerName: z.string().max(80),
        speakerRole: z.string().max(80),
        content: z.string().max(4000),
      })
    )
    .max(40),
  speakerTasks: z.array(z.object({ title: z.string().max(200), status: z.string().max(40) })).max(15),
  speakerMemories: z.array(z.object({ content: z.string().max(2000) })).max(10),
});

// Lightweight JWT structural guard ensuring authenticated Director calls carry a Firebase Bearer token
function requireBearerToken(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in as Director.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3 || parts.some((p) => p.length < 4)) {
    res.status(401).json({ error: 'Invalid authentication token format.' });
    return;
  }
  next();
}

function formatApiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API key error. Please check your API key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'AI rate limit reached. Please retry in a few seconds.',
    };
  }
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 503, message: raw };
  }
  return { status: 500, message: raw || 'AI orchestrator request failed.' };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // Autonomous AI Orchestrator Routes
  app.post('/api/ai/chat', requireBearerToken, async (req, res) => {
    const parsed = chatBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid chat request payload.' });
      return;
    }
    try {
      const result = await runEmployeeChat(parsed.data);
      res.json(result);
    } catch (error) {
      const formatted = formatApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/plan-project', requireBearerToken, async (req, res) => {
    const parsed = planProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid project planning payload.' });
      return;
    }
    try {
      const result = await planMultiAgentProject(parsed.data);
      res.json(result);
    } catch (error) {
      const formatted = formatApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/execute-task', requireBearerToken, async (req, res) => {
    const parsed = executeTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid task execution payload.' });
      return;
    }
    try {
      const result = await executeAutonomousTask(parsed.data);
      res.json(result);
    } catch (error) {
      const formatted = formatApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/synthesize-project', requireBearerToken, async (req, res) => {
    const parsed = synthesizeProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid project synthesis payload.' });
      return;
    }
    try {
      const result = await synthesizeProjectReport(parsed.data);
      res.json(result);
    } catch (error) {
      const formatted = formatApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/meeting-turn', requireBearerToken, async (req, res) => {
    const parsed = meetingTurnSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid meeting turn payload.' });
      return;
    }
    try {
      const result = await generateMeetingTurn(parsed.data);
      res.json(result);
    } catch (error) {
      const formatted = formatApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Static / Vite middleware
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);

  // Real-time WebSocket server for live office presence & instant event broadcast
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  const rooms = new Map<string, Set<WebSocket>>();

  interface ClientSocket extends WebSocket {
    officeRoomId?: string;
  }

  const broadcastToRoom = (roomId: string, payload: unknown, exclude?: WebSocket) => {
    const clients = rooms.get(roomId);
    if (!clients) return;
    const raw = JSON.stringify(payload);
    for (const client of clients) {
      if (client !== exclude && client.readyState === WebSocket.OPEN) {
        client.send(raw);
      }
    }
  };

  wss.on('connection', (ws: ClientSocket) => {
    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString()) as {
          type?: string;
          roomId?: string;
          payload?: Record<string, unknown>;
        };
        if (msg.type === 'join' && typeof msg.roomId === 'string' && /^[a-zA-Z0-9_-]{3,128}$/.test(msg.roomId)) {
          if (ws.officeRoomId) {
            rooms.get(ws.officeRoomId)?.delete(ws);
          }
          ws.officeRoomId = msg.roomId;
          if (!rooms.has(msg.roomId)) {
            rooms.set(msg.roomId, new Set());
          }
          rooms.get(msg.roomId)?.add(ws);
          const count = rooms.get(msg.roomId)?.size ?? 1;
          broadcastToRoom(msg.roomId, { type: 'office:presence', payload: { activeSessions: count } });
          ws.send(JSON.stringify({ type: 'office:presence', payload: { activeSessions: count } }));
          return;
        }

        if (
          ws.officeRoomId &&
          typeof msg.type === 'string' &&
          ['agent:state', 'agent:bubble', 'office:event'].includes(msg.type)
        ) {
          broadcastToRoom(ws.officeRoomId, { type: msg.type, payload: msg.payload ?? {} }, ws);
        }
      } catch {
        // Ignore malformed socket frames
      }
    });

    ws.on('close', () => {
      if (ws.officeRoomId) {
        const set = rooms.get(ws.officeRoomId);
        set?.delete(ws);
        if (set && set.size === 0) {
          rooms.delete(ws.officeRoomId);
        } else if (set) {
          broadcastToRoom(ws.officeRoomId, { type: 'office:presence', payload: { activeSessions: set.size } });
        }
      }
    });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Virtual Office server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
