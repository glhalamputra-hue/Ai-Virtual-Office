import { auth } from './firebase';
import type { Employee } from '../types/office';

async function postApi<TResponse>(url: string, body: unknown): Promise<TResponse> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in as Director first.');
  }
  const token = await user.getIdToken();
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string } & TResponse;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function serializeAgent(emp: Employee) {
  return {
    id: emp.id,
    name: emp.name,
    position: emp.position,
    department: emp.department,
    personality: emp.personality,
    skills: emp.skills,
    systemInstructions: emp.systemInstructions,
  };
}

export interface ChatApiResult {
  reply: string;
  shouldCreateTask: boolean;
  taskTitle: string;
  taskDescription: string;
  taskPriority: 'Low' | 'Medium' | 'High' | 'Critical';
  taskAssigneeId: string;
  isMultiAgentProject: boolean;
  shouldStartMeeting: boolean;
  meetingTitle: string;
  meetingAgenda: string;
  meetingParticipantIds: string[];
  newMemoryContent: string;
  newMemoryKeywords: string[];
}

export async function callEmployeeChatApi(params: {
  agent: Employee;
  directorMessage: string;
  companyName: string;
  memories: Array<{ category: string; content: string }>;
  activeTasks: Array<{ id: string; title: string; status: string; progress: number }>;
  recentMessages: Array<{ senderName: string; content: string }>;
  teamDirectory: Array<{ id: string; name: string; position: string }>;
}): Promise<ChatApiResult> {
  return postApi<ChatApiResult>('/api/ai/chat', {
    ...params,
    agent: serializeAgent(params.agent),
  });
}

export interface PlanProjectApiResult {
  kickoffAnnouncement: string;
  subtasks: Array<{
    assignedAgentId: string;
    title: string;
    description: string;
    priority: 'Low' | 'Medium' | 'High' | 'Critical';
    briefingMessage: string;
  }>;
}

export async function callPlanProjectApi(params: {
  title: string;
  brief: string;
  companyName: string;
  teamDirectory: Array<{ id: string; name: string; position: string; skills: string[] }>;
}): Promise<PlanProjectApiResult> {
  return postApi<PlanProjectApiResult>('/api/ai/plan-project', params);
}

export interface ExecuteTaskApiResult {
  planSteps: string[];
  reportSummary: string;
  deliverableMarkdown: string;
  selfEvaluation: string;
  keyMemoryContent: string;
  keyMemoryKeywords: string[];
  collaborationNote: string;
  collaborationTargetId: string;
}

export async function callExecuteTaskApi(params: {
  agent: Employee;
  companyName: string;
  taskTitle: string;
  taskDescription: string;
  priority: string;
  memories: Array<{ category: string; content: string }>;
  peerContext: Array<{ agentName: string; taskTitle: string; excerpt: string }>;
}): Promise<ExecuteTaskApiResult> {
  return postApi<ExecuteTaskApiResult>('/api/ai/execute-task', {
    ...params,
    agent: serializeAgent(params.agent),
  });
}

export async function callSynthesizeProjectApi(params: {
  projectTitle: string;
  projectBrief: string;
  companyName: string;
  completedSubtasks: Array<{ agentName: string; role: string; title: string; output: string }>;
}): Promise<{ summary: string; finalMarkdown: string }> {
  return postApi<{ summary: string; finalMarkdown: string }>('/api/ai/synthesize-project', params);
}

export async function callMeetingTurnApi(params: {
  meetingTitle: string;
  agenda: string;
  companyName: string;
  speaker: Employee;
  turnType: 'opening' | 'report' | 'opinion' | 'question' | 'response' | 'closing';
  transcript: Array<{ speakerName: string; speakerRole: string; content: string }>;
  speakerTasks: Array<{ title: string; status: string }>;
  speakerMemories: Array<{ content: string }>;
}): Promise<{ content: string; decisions: string[]; summary: string }> {
  return postApi<{ content: string; decisions: string[]; summary: string }>('/api/ai/meeting-turn', {
    ...params,
    speaker: serializeAgent(params.speaker),
  });
}

// Auto-reconnecting WebSocket client for real-time office presence & cross-tab speech bubbles
export interface OfficeSocketEvent {
  type: 'office:presence' | 'agent:state' | 'agent:bubble' | 'office:event';
  payload: Record<string, unknown>;
}

export class OfficeSocketClient {
  private ws: WebSocket | null = null;
  private roomId = '';
  private closed = false;
  private reconnectTimer: number | null = null;
  private onEvent: (ev: OfficeSocketEvent) => void;

  constructor(onEvent: (ev: OfficeSocketEvent) => void) {
    this.onEvent = onEvent;
  }

  public connect(roomId: string) {
    this.roomId = roomId;
    this.closed = false;
    this.openSocket();
  }

  private openSocket() {
    if (this.closed || typeof window === 'undefined') return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/ws`;
    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        if (this.roomId) {
          ws.send(JSON.stringify({ type: 'join', roomId: this.roomId }));
        }
      };

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(String(event.data)) as OfficeSocketEvent;
          if (parsed && parsed.type) {
            this.onEvent(parsed);
          }
        } catch {
          // ignore
        }
      };

      ws.onclose = () => {
        if (!this.closed) {
          this.reconnectTimer = window.setTimeout(() => this.openSocket(), 2500);
        }
      };
    } catch {
      if (!this.closed) {
        this.reconnectTimer = window.setTimeout(() => this.openSocket(), 3500);
      }
    }
  }

  public emit(type: 'agent:state' | 'agent:bubble' | 'office:event', payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type, payload }));
    }
  }

  public disconnect() {
    this.closed = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
    this.ws = null;
  }
}
