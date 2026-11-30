import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { DEFAULT_EMPLOYEES, INITIAL_MEMORIES } from '../data/employees';
import type {
  ActivityActionType,
  ActivityLog,
  AvailabilityStatus,
  ChatMessage,
  Employee,
  EmployeeState,
  Meeting,
  MeetingStatus,
  MeetingTurn,
  MeetingTurnType,
  Memory,
  MemoryCategory,
  Project,
  ProjectStatus,
  Task,
  TaskPriority,
  TaskStatus,
  UserProfile,
  WorkReport,
} from '../types/office';

// Defensive sanitization helpers matching firebase-blueprint.json & firestore.rules
export function makeSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 12);
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'id';
  return `${cleanPrefix}_${Date.now().toString(36)}_${rand}`.slice(0, 64);
}

function clampStr(val: string, maxLen: number, fallback = ''): string {
  const trimmed = (val ?? '').toString().trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function clampList(arr: string[], maxItems: number, maxItemLen = 160): string[] {
  return (Array.isArray(arr) ? arr : [])
    .map((item) => clampStr(String(item), maxItemLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function clampNumber(val: number, min: number, max: number): number {
  const num = Number.isFinite(val) ? val : min;
  return Math.max(min, Math.min(max, num));
}

export async function initializeDirectorWorkspace(
  uid: string,
  displayName: string,
  email: string
): Promise<UserProfile> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const profile: UserProfile = {
        uid,
        ownerId: uid,
        displayName: clampStr(displayName, 100, 'Director'),
        email: clampStr(email, 200, 'director@virtualoffice.local'),
        companyName: 'Aether Works Studio',
        role: 'director',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, profile);

      // Seed the 5 AI employees
      for (const emp of DEFAULT_EMPLOYEES) {
        const empRef = doc(db, 'users', uid, 'employees', emp.id);
        await setDoc(empRef, {
          ...emp,
          ownerId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      // Seed foundational identity memories
      for (const mem of INITIAL_MEMORIES) {
        const memId = makeSafeId(`mem_${mem.employeeId}`);
        const memRef = doc(db, 'users', uid, 'memories', memId);
        await setDoc(memRef, {
          id: memId,
          ownerId: uid,
          employeeId: mem.employeeId,
          category: mem.category,
          content: clampStr(mem.content, 2000),
          keywords: clampList(mem.keywords, 10, 60),
          importance: clampNumber(mem.importance, 1, 10),
          createdAt: serverTimestamp(),
        });
      }

      // Log initial office opening
      await logActivity(
        uid,
        'alex',
        'Alex',
        'office_event',
        'Virtual office opened. All five AI specialists are stationed and ready for Director instructions.',
        ''
      );

      return profile;
    }

    // Ensure all 5 default employees exist (idempotent check)
    for (const emp of DEFAULT_EMPLOYEES) {
      const empRef = doc(db, 'users', uid, 'employees', emp.id);
      const empSnap = await getDoc(empRef);
      if (!empSnap.exists()) {
        await setDoc(empRef, {
          ...emp,
          ownerId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function updateCompanyName(uid: string, companyName: string) {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      companyName: clampStr(companyName, 100, 'Aether Works Studio'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateEmployeeLiveState(
  uid: string,
  employeeId: string,
  patch: {
    state?: EmployeeState;
    availability?: AvailabilityStatus;
    currentActivity?: string;
    currentTaskId?: string;
    tileX?: number;
    tileY?: number;
  }
) {
  const path = `users/${uid}/employees/${employeeId}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (patch.state !== undefined) payload.state = patch.state;
    if (patch.availability !== undefined) payload.availability = patch.availability;
    if (patch.currentActivity !== undefined) {
      payload.currentActivity = clampStr(patch.currentActivity, 200, '');
    }
    if (patch.currentTaskId !== undefined) {
      payload.currentTaskId = clampStr(patch.currentTaskId, 128, '');
    }
    if (patch.tileX !== undefined) payload.tileX = clampNumber(patch.tileX, 0, 50);
    if (patch.tileY !== undefined) payload.tileY = clampNumber(patch.tileY, 0, 50);

    await updateDoc(doc(db, 'users', uid, 'employees', employeeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createProjectDoc(
  uid: string,
  data: { title: string; brief: string; leadAgentId?: string }
): Promise<string> {
  const id = makeSafeId('proj');
  const path = `users/${uid}/projects/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'projects', id), {
      id,
      ownerId: uid,
      title: clampStr(data.title, 160, 'Untitled Project'),
      brief: clampStr(data.brief, 2000, 'Company project initiative'),
      leadAgentId: clampStr(data.leadAgentId || 'michael', 64, 'michael'),
      status: 'Planning' as ProjectStatus,
      progress: 0,
      finalSummary: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProjectDoc(
  uid: string,
  projectId: string,
  patch: { status?: ProjectStatus; progress?: number; finalSummary?: string }
) {
  const path = `users/${uid}/projects/${projectId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.status !== undefined) payload.status = patch.status;
    if (patch.progress !== undefined) payload.progress = clampNumber(patch.progress, 0, 100);
    if (patch.finalSummary !== undefined) {
      payload.finalSummary = clampStr(patch.finalSummary, 15000, '');
    }
    await updateDoc(doc(db, 'users', uid, 'projects', projectId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createTaskDoc(
  uid: string,
  data: {
    title: string;
    description: string;
    assignedAgentId: string;
    createdBy?: string;
    priority?: TaskPriority;
    deadline?: string;
    projectId?: string;
    planSteps?: string[];
  }
): Promise<string> {
  const id = makeSafeId('task');
  const path = `users/${uid}/tasks/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'tasks', id), {
      id,
      ownerId: uid,
      projectId: clampStr(data.projectId || '', 128, ''),
      title: clampStr(data.title, 180, 'Untitled Task'),
      description: clampStr(data.description, 2500, 'Execute assigned task.'),
      assignedAgentId: clampStr(data.assignedAgentId, 64, 'michael'),
      createdBy: clampStr(data.createdBy || 'director', 64, 'director'),
      priority: (data.priority || 'Medium') as TaskPriority,
      status: 'Assigned' as TaskStatus,
      deadline: clampStr(data.deadline || '', 64, ''),
      progress: 0,
      planSteps: clampList(data.planSteps || [], 10, 200),
      output: '',
      evaluation: '',
      errorInfo: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTaskExecution(
  uid: string,
  taskId: string,
  patch: {
    status?: TaskStatus;
    progress?: number;
    planSteps?: string[];
    output?: string;
    evaluation?: string;
    errorInfo?: string;
  }
) {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.status !== undefined) payload.status = patch.status;
    if (patch.progress !== undefined) payload.progress = clampNumber(patch.progress, 0, 100);
    if (patch.planSteps !== undefined) payload.planSteps = clampList(patch.planSteps, 10, 200);
    if (patch.output !== undefined) payload.output = clampStr(patch.output, 20000, '');
    if (patch.evaluation !== undefined) payload.evaluation = clampStr(patch.evaluation, 2000, '');
    if (patch.errorInfo !== undefined) payload.errorInfo = clampStr(patch.errorInfo, 1000, '');
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelTaskDoc(uid: string, taskId: string) {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTaskDoc(uid: string, taskId: string) {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createMessageDoc(
  uid: string,
  data: {
    conversationId: string;
    senderId: string;
    senderName: string;
    recipientId: string;
    content: string;
    messageType: 'direct' | 'inter_agent' | 'system';
  }
): Promise<string> {
  const id = makeSafeId('msg');
  const path = `users/${uid}/messages/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'messages', id), {
      id,
      ownerId: uid,
      conversationId: clampStr(data.conversationId, 128, 'general'),
      senderId: clampStr(data.senderId, 64, 'director'),
      senderName: clampStr(data.senderName, 80, 'Director'),
      recipientId: clampStr(data.recipientId, 64, 'alex'),
      content: clampStr(data.content, 8000, '...'),
      messageType: data.messageType,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createMemoryDoc(
  uid: string,
  data: {
    employeeId: string;
    category: MemoryCategory;
    content: string;
    keywords: string[];
    importance?: number;
  }
): Promise<string> {
  const id = makeSafeId('mem');
  const path = `users/${uid}/memories/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'memories', id), {
      id,
      ownerId: uid,
      employeeId: clampStr(data.employeeId, 64, 'alex'),
      category: data.category,
      content: clampStr(data.content, 2000, 'Context recorded.'),
      keywords: clampList(data.keywords, 10, 60),
      importance: clampNumber(data.importance ?? 6, 1, 10),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteMemoryDoc(uid: string, memoryId: string) {
  const path = `users/${uid}/memories/${memoryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'memories', memoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createMeetingDoc(
  uid: string,
  data: {
    title: string;
    agenda: string;
    hostAgentId: string;
    participantIds: string[];
  }
): Promise<string> {
  const id = makeSafeId('meet');
  const path = `users/${uid}/meetings/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'meetings', id), {
      id,
      ownerId: uid,
      title: clampStr(data.title, 180, 'Team Sync'),
      agenda: clampStr(data.agenda, 2000, 'Discuss active company priorities.'),
      hostAgentId: clampStr(data.hostAgentId, 64, 'michael'),
      participantIds: clampList(data.participantIds, 6, 64),
      status: 'In Progress' as MeetingStatus,
      decisions: [],
      summary: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addMeetingTurnDoc(
  uid: string,
  meetingId: string,
  data: {
    speakerId: string;
    speakerName: string;
    speakerRole: string;
    content: string;
    turnType: MeetingTurnType;
  }
): Promise<string> {
  const id = makeSafeId('turn');
  const path = `users/${uid}/meetings/${meetingId}/turns/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'meetings', meetingId, 'turns', id), {
      id,
      ownerId: uid,
      meetingId,
      speakerId: clampStr(data.speakerId, 64, 'michael'),
      speakerName: clampStr(data.speakerName, 80, 'Michael'),
      speakerRole: clampStr(data.speakerRole, 80, 'Project Manager'),
      content: clampStr(data.content, 4000, '...'),
      turnType: data.turnType,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function completeMeetingDoc(
  uid: string,
  meetingId: string,
  decisions: string[],
  summary: string
) {
  const path = `users/${uid}/meetings/${meetingId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'meetings', meetingId), {
      status: 'Completed' as MeetingStatus,
      decisions: clampList(decisions, 10, 240),
      summary: clampStr(summary, 10000, 'Meeting concluded.'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createReportDoc(
  uid: string,
  data: {
    title: string;
    authorAgentId: string;
    authorName: string;
    taskId?: string;
    projectId?: string;
    summary: string;
    content: string;
  }
): Promise<string> {
  const id = makeSafeId('rep');
  const path = `users/${uid}/reports/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'reports', id), {
      id,
      ownerId: uid,
      title: clampStr(data.title, 180, 'Work Report'),
      authorAgentId: clampStr(data.authorAgentId, 64, 'michael'),
      authorName: clampStr(data.authorName, 80, 'Michael'),
      taskId: clampStr(data.taskId || '', 128, ''),
      projectId: clampStr(data.projectId || '', 128, ''),
      summary: clampStr(data.summary, 1000, 'Report completed.'),
      content: clampStr(data.content, 20000, 'No report content.'),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function logActivity(
  uid: string,
  actorId: string,
  actorName: string,
  actionType: ActivityActionType,
  message: string,
  targetId = ''
): Promise<string> {
  const id = makeSafeId('act');
  const path = `users/${uid}/activity_logs/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'activity_logs', id), {
      id,
      ownerId: uid,
      actorId: clampStr(actorId, 64, 'director'),
      actorName: clampStr(actorName, 80, 'Director'),
      actionType,
      message: clampStr(message, 500, 'Office activity recorded.'),
      targetId: clampStr(targetId, 128, ''),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// Relevance-based Memory Retrieval for Autonomous AI Context
export function retrieveRelevantMemories(
  allMemories: Memory[],
  employeeId: string,
  queryText: string,
  limit = 6
): Memory[] {
  const tokens = queryText
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2);

  const ownMemories = allMemories.filter((m) => m.employeeId === employeeId);
  const scored = ownMemories.map((mem) => {
    let score = mem.importance * 1.2;
    if (mem.category === 'identity') score += 4;
    const haystack = `${mem.content} ${mem.keywords.join(' ')}`.toLowerCase();
    for (const token of tokens) {
      if (haystack.includes(token)) score += 3;
    }
    return { mem, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.mem);
}

// Real-time Subscriptions (strictly scoped with ownerId == uid matching firestore.rules allow list)
export function subscribeOfficeCollections(
  uid: string,
  handlers: {
    onProfile: (profile: UserProfile | null) => void;
    onEmployees: (items: Employee[]) => void;
    onProjects: (items: Project[]) => void;
    onTasks: (items: Task[]) => void;
    onMessages: (items: ChatMessage[]) => void;
    onMemories: (items: Memory[]) => void;
    onMeetings: (items: Meeting[]) => void;
    onReports: (items: WorkReport[]) => void;
    onActivities: (items: ActivityLog[]) => void;
  }
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  const listenDoc = <T,>(path: string, ref: ReturnType<typeof doc>, cb: (val: T | null) => void) => {
    unsubs.push(
      onSnapshot(
        ref,
        (snap) => cb(snap.exists() ? (snap.data() as T) : null),
        (err) => handleFirestoreError(err, OperationType.GET, path)
      )
    );
  };

  const toMillis = (ts: unknown): number => {
    if (!ts) return 0;
    if (typeof ts === 'object' && ts !== null && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
      return (ts as { toMillis: () => number }).toMillis();
    }
    if (typeof ts === 'number') return ts;
    return 0;
  };

  const listenCol = <T extends { createdAt?: unknown }>(
    colName: string,
    cb: (items: T[]) => void,
    sortDir?: 'asc' | 'desc'
  ) => {
    const path = `users/${uid}/${colName}`;
    const baseRef = collection(db, 'users', uid, colName);
    const q = query(baseRef, where('ownerId', '==', uid));

    unsubs.push(
      onSnapshot(
        q,
        (snap) => {
          const items = snap.docs.map((d) => d.data() as T);
          if (sortDir) {
            items.sort((a, b) => {
              const diff = toMillis(a.createdAt) - toMillis(b.createdAt);
              return sortDir === 'asc' ? diff : -diff;
            });
          }
          cb(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, path)
      )
    );
  };

  listenDoc<UserProfile>(`users/${uid}`, doc(db, 'users', uid), handlers.onProfile);
  listenCol<Employee>('employees', handlers.onEmployees);
  listenCol<Project>('projects', handlers.onProjects, 'desc');
  listenCol<Task>('tasks', handlers.onTasks, 'desc');
  listenCol<ChatMessage>('messages', handlers.onMessages, 'asc');
  listenCol<Memory>('memories', handlers.onMemories, 'desc');
  listenCol<Meeting>('meetings', handlers.onMeetings, 'desc');
  listenCol<WorkReport>('reports', handlers.onReports, 'desc');
  listenCol<ActivityLog>('activity_logs', handlers.onActivities, 'desc');

  return () => {
    unsubs.forEach((u) => u());
  };
}

export function subscribeMeetingTurns(
  uid: string,
  meetingId: string,
  onTurns: (turns: MeetingTurn[]) => void
): Unsubscribe {
  const path = `users/${uid}/meetings/${meetingId}/turns`;
  const q = query(
    collection(db, 'users', uid, 'meetings', meetingId, 'turns'),
    where('ownerId', '==', uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as MeetingTurn);
      items.sort((a, b) => {
        const aMs =
          a.createdAt && typeof a.createdAt === 'object' && 'toMillis' in a.createdAt
            ? (a.createdAt as { toMillis: () => number }).toMillis()
            : 0;
        const bMs =
          b.createdAt && typeof b.createdAt === 'object' && 'toMillis' in b.createdAt
            ? (b.createdAt as { toMillis: () => number }).toMillis()
            : 0;
        return aMs - bMs;
      });
      onTurns(items);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}
