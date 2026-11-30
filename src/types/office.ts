export type EmployeeState =
  | 'Idle'
  | 'Walking'
  | 'Working'
  | 'Thinking'
  | 'Meeting'
  | 'Talking'
  | 'Waiting'
  | 'Error';

export type AvailabilityStatus = 'Available' | 'Busy' | 'In Meeting' | 'Offline';

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type TaskStatus =
  | 'Pending'
  | 'Assigned'
  | 'In Progress'
  | 'Waiting'
  | 'Review'
  | 'Completed'
  | 'Failed'
  | 'Cancelled';

export type ProjectStatus = 'Planning' | 'Active' | 'Review' | 'Completed' | 'Cancelled';

export type MemoryCategory =
  | 'identity'
  | 'role_knowledge'
  | 'task_history'
  | 'project_context'
  | 'important_findings'
  | 'conversation';

export type MeetingStatus = 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';

export type MeetingTurnType =
  | 'opening'
  | 'report'
  | 'opinion'
  | 'question'
  | 'response'
  | 'director'
  | 'closing';

export type ActivityActionType =
  | 'task_created'
  | 'task_started'
  | 'task_completed'
  | 'task_failed'
  | 'agent_collab'
  | 'meeting_started'
  | 'meeting_completed'
  | 'report_filed'
  | 'memory_saved'
  | 'office_event';

export interface UserProfile {
  uid: string;
  ownerId: string;
  displayName: string;
  email: string;
  companyName: string;
  role: 'director';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Employee {
  id: string;
  ownerId: string;
  name: string;
  position: string;
  department: string;
  personality: string;
  description: string;
  skills: string[];
  systemInstructions: string;
  state: EmployeeState;
  availability: AvailabilityStatus;
  currentActivity: string;
  currentTaskId: string;
  tileX: number;
  tileY: number;
  deskX: number;
  deskY: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Project {
  id: string;
  ownerId: string;
  title: string;
  brief: string;
  leadAgentId: string;
  status: ProjectStatus;
  progress: number;
  finalSummary: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Task {
  id: string;
  ownerId: string;
  projectId: string;
  title: string;
  description: string;
  assignedAgentId: string;
  createdBy: string;
  priority: TaskPriority;
  status: TaskStatus;
  deadline: string;
  progress: number;
  planSteps: string[];
  output: string;
  evaluation: string;
  errorInfo: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  ownerId: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  recipientId: string;
  content: string;
  messageType: 'direct' | 'inter_agent' | 'system';
  createdAt?: unknown;
}

export interface Memory {
  id: string;
  ownerId: string;
  employeeId: string;
  category: MemoryCategory;
  content: string;
  keywords: string[];
  importance: number;
  createdAt?: unknown;
}

export interface Meeting {
  id: string;
  ownerId: string;
  title: string;
  agenda: string;
  hostAgentId: string;
  participantIds: string[];
  status: MeetingStatus;
  decisions: string[];
  summary: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MeetingTurn {
  id: string;
  ownerId: string;
  meetingId: string;
  speakerId: string;
  speakerName: string;
  speakerRole: string;
  content: string;
  turnType: MeetingTurnType;
  createdAt?: unknown;
}

export interface WorkReport {
  id: string;
  ownerId: string;
  title: string;
  authorAgentId: string;
  authorName: string;
  taskId: string;
  projectId: string;
  summary: string;
  content: string;
  createdAt?: unknown;
}

export interface ActivityLog {
  id: string;
  ownerId: string;
  actorId: string;
  actorName: string;
  actionType: ActivityActionType;
  message: string;
  targetId: string;
  createdAt?: unknown;
}

export type NavTab = 'office' | 'tasks' | 'projects' | 'meetings' | 'reports' | 'logs';

export interface InteractiveObjectInfo {
  id: string;
  type:
    | 'desk'
    | 'computer'
    | 'chair'
    | 'meeting_table'
    | 'bookshelf'
    | 'reception_desk'
    | 'sofa'
    | 'door'
    | 'whiteboard'
    | 'coffee_machine'
    | 'water_dispenser'
    | 'plant';
  name: string;
  room: string;
  tileX: number;
  tileY: number;
  width: number;
  height: number;
  description: string;
  actionLabel: string;
  ownerAgentId?: string;
}
