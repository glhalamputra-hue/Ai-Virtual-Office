import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { ChevronLeft, ChevronRight, X, AlertCircle } from 'lucide-react';
import { auth } from './lib/firebase';
import {
  addMeetingTurnDoc,
  cancelTaskDoc,
  completeMeetingDoc,
  createMeetingDoc,
  createMemoryDoc,
  createMessageDoc,
  createProjectDoc,
  createReportDoc,
  createTaskDoc,
  deleteMemoryDoc,
  deleteTaskDoc,
  initializeDirectorWorkspace,
  logActivity,
  retrieveRelevantMemories,
  subscribeOfficeCollections,
  updateCompanyName,
  updateEmployeeLiveState,
  updateProjectDoc,
  updateTaskExecution,
} from './lib/officeStore';
import {
  callEmployeeChatApi,
  callExecuteTaskApi,
  callMeetingTurnApi,
  callPlanProjectApi,
  callSynthesizeProjectApi,
  OfficeSocketClient,
} from './lib/apiClient';
import { soundFX } from './lib/sound';
import type {
  ActivityLog,
  ChatMessage,
  Employee,
  InteractiveObjectInfo,
  Meeting,
  MeetingTurn,
  Memory,
  MemoryCategory,
  NavTab,
  Project,
  Task,
  TaskPriority,
  UserProfile,
  WorkReport,
} from './types/office';
import { AuthGate } from './components/AuthGate';
import { OfficeHeader } from './components/OfficeHeader';
import { OfficeCanvas } from './game/OfficeCanvas';
import { PortraitAvatar } from './components/PortraitAvatar';
import { EmployeeDrawer } from './components/EmployeeDrawer';
import { NewTaskModal } from './components/NewTaskModal';
import { ObjectInspectorModal } from './components/ObjectInspectorModal';
import { TaskDashboard } from './components/TaskDashboard';
import { ProjectDashboard } from './components/ProjectDashboard';
import { MeetingRoomPanel } from './components/MeetingRoomPanel';
import { ReportsView } from './components/ReportsView';
import { LogsView } from './components/LogsView';

function stateAccentText(state: Employee['state']): string {
  switch (state) {
    case 'Working':
      return 'text-[#4ADE80]';
    case 'Thinking':
      return 'text-[#38BDF8]';
    case 'Meeting':
      return 'text-[#C4B5FD]';
    case 'Talking':
      return 'text-[#FBBF24]';
    case 'Error':
      return 'text-[#F87171]';
    default:
      return 'text-[#94A3B8]';
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [workspaceReady, setWorkspaceReady] = useState(false);

  // Firestore real-time state
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [reports, setReports] = useState<WorkReport[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);

  // UI & Interactive State
  const [activeTab, setActiveTab] = useState<NavTab>('office');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [focusEmployeeId, setFocusEmployeeId] = useState<string | null>(null);
  const [selectedObject, setSelectedObject] = useState<InteractiveObjectInfo | null>(null);
  const [showNewTaskModal, setShowNewTaskModal] = useState(false);
  const [initialReportId, setInitialReportId] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);

  // Live async operation flags
  const [chatBusy, setChatBusy] = useState(false);
  const [orchestrating, setOrchestrating] = useState(false);
  const [meetingBusy, setMeetingBusy] = useState(false);
  const [bannerNotice, setBannerNotice] = useState<{ tone: 'info' | 'error'; text: string } | null>(null);
  const [speechBubbles, setSpeechBubbles] = useState<Record<string, string>>({});

  // Refs for fresh state inside async workflows
  const employeesRef = useRef(employees);
  const tasksRef = useRef(tasks);
  const memoriesRef = useRef(memories);
  const messagesRef = useRef(messages);
  const profileRef = useRef(profile);
  const socketRef = useRef<OfficeSocketClient | null>(null);
  const runningTasksRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    employeesRef.current = employees;
  }, [employees]);
  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);
  useEffect(() => {
    memoriesRef.current = memories;
  }, [memories]);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);
  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  const showBubble = useCallback((agentId: string, text: string, durationMs = 5500) => {
    setSpeechBubbles((prev) => ({ ...prev, [agentId]: text }));
    socketRef.current?.emit('agent:bubble', { agentId, text });
    window.setTimeout(() => {
      setSpeechBubbles((prev) => {
        if (prev[agentId] !== text) return prev;
        const copy = { ...prev };
        delete copy[agentId];
        return copy;
      });
    }, durationMs);
  }, []);

  const showNotice = useCallback((text: string, tone: 'info' | 'error' = 'info') => {
    setBannerNotice({ text, tone });
    window.setTimeout(() => {
      setBannerNotice((prev) => (prev?.text === text ? null : prev));
    }, 6500);
  }, []);

  // Auth Listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Initialize Workspace + Firestore Realtime Listeners + WebSocket Room
  useEffect(() => {
    if (!user) {
      setWorkspaceReady(false);
      return;
    }

    let unsubFirestore: (() => void) | null = null;
    let cancelled = false;

    const socket = new OfficeSocketClient((ev) => {
      if (ev.type === 'agent:bubble' && typeof ev.payload.agentId === 'string' && typeof ev.payload.text === 'string') {
        const aId = ev.payload.agentId;
        const txt = ev.payload.text;
        setSpeechBubbles((prev) => ({ ...prev, [aId]: txt }));
      }
    });
    socketRef.current = socket;
    socket.connect(user.uid);

    void (async () => {
      try {
        await initializeDirectorWorkspace(
          user.uid,
          user.displayName || 'Director',
          user.email || 'director@virtualoffice.local'
        );
        if (cancelled) return;
        unsubFirestore = subscribeOfficeCollections(user.uid, {
          onProfile: setProfile,
          onEmployees: (list) => {
            const order = ['michael', 'alex', 'sarah', 'david', 'emma'];
            list.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
            setEmployees(list);
          },
          onProjects: setProjects,
          onTasks: setTasks,
          onMessages: setMessages,
          onMemories: setMemories,
          onMeetings: setMeetings,
          onReports: setReports,
          onActivities: setActivities,
        });
        setWorkspaceReady(true);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to initialize virtual office workspace.';
        showNotice(msg, 'error');
      }
    })();

    return () => {
      cancelled = true;
      unsubFirestore?.();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user, showNotice]);

  // --- Autonomous Task Execution Engine ---
  const runTaskAutonomous = useCallback(
    async (task: Task): Promise<Task | null> => {
      if (!user) return null;
      if (runningTasksRef.current.has(task.id)) return null;
      const agent = employeesRef.current.find((e) => e.id === task.assignedAgentId);
      if (!agent) return null;

      runningTasksRef.current.add(task.id);
      const uid = user.uid;
      const companyName = profileRef.current?.companyName || 'Aether Works Studio';

      try {
        // Step 1: Thinking & Walking to Desk
        await updateTaskExecution(uid, task.id, {
          status: 'In Progress',
          progress: 15,
          errorInfo: '',
        });
        await updateEmployeeLiveState(uid, agent.id, {
          state: 'Thinking',
          availability: 'Busy',
          currentTaskId: task.id,
          currentActivity: `Planning: ${task.title}`,
        });
        showBubble(agent.id, `Planning: ${task.title.slice(0, 26)}`);
        await logActivity(uid, agent.id, agent.name, 'task_started', `Started planning "${task.title}"`, task.id);

        // Give visual movement a moment to begin before shifting to Working
        await new Promise((r) => setTimeout(r, 900));

        // Step 2: Working at Desk + Calling Gemini Server-Side Orchestrator
        await updateEmployeeLiveState(uid, agent.id, {
          state: 'Working',
          availability: 'Busy',
          currentTaskId: task.id,
          currentActivity: `Working on: ${task.title}`,
        });
        await updateTaskExecution(uid, task.id, { progress: 45 });

        const relevantMems = retrieveRelevantMemories(
          memoriesRef.current,
          agent.id,
          `${task.title} ${task.description}`,
          6
        ).map((m) => ({ category: m.category, content: m.content }));

        // Gather sibling completed tasks if part of a multi-agent project
        const peerContext = task.projectId
          ? tasksRef.current
              .filter((t) => t.projectId === task.projectId && t.id !== task.id && t.status === 'Completed' && t.output)
              .map((t) => {
                const peerEmp = employeesRef.current.find((e) => e.id === t.assignedAgentId);
                return {
                  agentName: peerEmp?.name ?? t.assignedAgentId,
                  taskTitle: t.title,
                  excerpt: t.output.slice(0, 1400),
                };
              })
          : [];

        const result = await callExecuteTaskApi({
          agent,
          companyName,
          taskTitle: task.title,
          taskDescription: task.description,
          priority: task.priority,
          memories: relevantMems,
          peerContext,
        });

        // Step 3: Persist Deliverable, Report, Memory & Inter-Agent Handoff
        await updateTaskExecution(uid, task.id, {
          status: 'Completed',
          progress: 100,
          planSteps: result.planSteps,
          output: result.deliverableMarkdown,
          evaluation: result.selfEvaluation,
          errorInfo: '',
        });

        const reportId = await createReportDoc(uid, {
          title: task.title,
          authorAgentId: agent.id,
          authorName: agent.name,
          taskId: task.id,
          projectId: task.projectId,
          summary: result.reportSummary,
          content: result.deliverableMarkdown,
        });

        await createMemoryDoc(uid, {
          employeeId: agent.id,
          category: 'task_history',
          content: result.keyMemoryContent,
          keywords: result.keyMemoryKeywords,
          importance: 7,
        });

        // Inter-agent collaboration note
        if (result.collaborationNote && result.collaborationTargetId && result.collaborationTargetId !== agent.id) {
          await createMessageDoc(uid, {
            conversationId: `collab_${task.projectId || task.id}`,
            senderId: agent.id,
            senderName: agent.name,
            recipientId: result.collaborationTargetId,
            content: result.collaborationNote,
            messageType: 'inter_agent',
          });
          await logActivity(
            uid,
            agent.id,
            agent.name,
            'agent_collab',
            `Shared findings from "${task.title}" with ${result.collaborationTargetId}`,
            task.id
          );
        }

        await logActivity(
          uid,
          agent.id,
          agent.name,
          'task_completed',
          `Completed "${task.title}" and filed work report.`,
          reportId
        );

        await updateEmployeeLiveState(uid, agent.id, {
          state: 'Idle',
          availability: 'Available',
          currentTaskId: '',
          currentActivity: `Completed: ${task.title}`,
        });

        showBubble(agent.id, 'Report filed for Director!');
        soundFX.playTaskComplete();

        return {
          ...task,
          status: 'Completed',
          progress: 100,
          planSteps: result.planSteps,
          output: result.deliverableMarkdown,
          evaluation: result.selfEvaluation,
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Task execution failed.';
        await updateTaskExecution(uid, task.id, {
          status: 'Failed',
          errorInfo: msg,
        });
        await updateEmployeeLiveState(uid, agent.id, {
          state: 'Error',
          availability: 'Available',
          currentTaskId: '',
          currentActivity: `Task failed: ${task.title}`,
        });
        await logActivity(uid, agent.id, agent.name, 'task_failed', `Failed "${task.title}": ${msg}`, task.id);
        showBubble(agent.id, 'Encountered an error');
        showNotice(`${agent.name} could not complete "${task.title}": ${msg}`, 'error');
        return null;
      } finally {
        runningTasksRef.current.delete(task.id);
      }
    },
    [user, showBubble, showNotice]
  );

  // --- Multi-Agent Project Orchestration (Michael leads & coordinates team) ---
  const handleLaunchProject = useCallback(
    async (title: string, brief: string) => {
      if (!user || orchestrating) return;
      setOrchestrating(true);
      const uid = user.uid;
      const companyName = profileRef.current?.companyName || 'Aether Works Studio';

      try {
        const projectId = await createProjectDoc(uid, { title, brief, leadAgentId: 'michael' });
        await updateEmployeeLiveState(uid, 'michael', {
          state: 'Thinking',
          availability: 'Busy',
          currentActivity: `Planning project: ${title}`,
        });
        showBubble('michael', `Planning "${title.slice(0, 22)}"`);
        await logActivity(uid, 'michael', 'Michael', 'office_event', `Initiated multi-agent project "${title}".`, projectId);

        const plan = await callPlanProjectApi({
          title,
          brief,
          companyName,
          teamDirectory: employeesRef.current.map((e) => ({
            id: e.id,
            name: e.name,
            position: e.position,
            skills: e.skills,
          })),
        });

        await updateProjectDoc(uid, projectId, { status: 'Active', progress: 15 });
        await createMessageDoc(uid, {
          conversationId: 'direct_michael',
          senderId: 'michael',
          senderName: 'Michael',
          recipientId: 'director',
          content: plan.kickoffAnnouncement,
          messageType: 'direct',
        });

        // Create delegated subtasks & inter-agent briefing messages
        const createdTasks: Task[] = [];
        for (const sub of plan.subtasks) {
          const taskId = await createTaskDoc(uid, {
            title: sub.title,
            description: sub.description,
            assignedAgentId: sub.assignedAgentId,
            createdBy: 'michael',
            priority: sub.priority,
            projectId,
          });
          await createMessageDoc(uid, {
            conversationId: `collab_${projectId}`,
            senderId: 'michael',
            senderName: 'Michael',
            recipientId: sub.assignedAgentId,
            content: sub.briefingMessage,
            messageType: 'inter_agent',
          });
          await logActivity(
            uid,
            'michael',
            'Michael',
            'agent_collab',
            `Delegated "${sub.title}" to ${sub.assignedAgentId}.`,
            taskId
          );

          createdTasks.push({
            id: taskId,
            ownerId: uid,
            projectId,
            title: sub.title,
            description: sub.description,
            assignedAgentId: sub.assignedAgentId,
            createdBy: 'michael',
            priority: sub.priority,
            status: 'Assigned',
            deadline: '',
            progress: 0,
            planSteps: [],
            output: '',
            evaluation: '',
            errorInfo: '',
          });
        }

        await updateEmployeeLiveState(uid, 'michael', {
          state: 'Waiting',
          availability: 'Busy',
          currentActivity: `Monitoring team progress on ${title}`,
        });

        // Execute specialist subtasks sequentially so downstream agents can read upstream peer outputs
        const completedResults: Array<{ agentName: string; role: string; title: string; output: string }> = [];
        for (let i = 0; i < createdTasks.length; i++) {
          const done = await runTaskAutonomous(createdTasks[i]);
          if (done && done.output) {
            const emp = employeesRef.current.find((e) => e.id === done.assignedAgentId);
            completedResults.push({
              agentName: emp?.name ?? done.assignedAgentId,
              role: emp?.position ?? 'Specialist',
              title: done.title,
              output: done.output,
            });
          }
          const pct = Math.min(85, Math.round(15 + ((i + 1) / createdTasks.length) * 70));
          await updateProjectDoc(uid, projectId, { progress: pct });
        }

        // Michael synthesizes unified executive project report
        if (completedResults.length > 0) {
          await updateEmployeeLiveState(uid, 'michael', {
            state: 'Working',
            availability: 'Busy',
            currentActivity: `Compiling final report: ${title}`,
          });
          showBubble('michael', 'Compiling executive report...');
          const synthesis = await callSynthesizeProjectApi({
            projectTitle: title,
            projectBrief: brief,
            companyName,
            completedSubtasks: completedResults,
          });

          await updateProjectDoc(uid, projectId, {
            status: 'Completed',
            progress: 100,
            finalSummary: synthesis.finalMarkdown,
          });

          const repId = await createReportDoc(uid, {
            title: `Executive Project Report: ${title}`,
            authorAgentId: 'michael',
            authorName: 'Michael',
            projectId,
            summary: synthesis.summary,
            content: synthesis.finalMarkdown,
          });

          await createMemoryDoc(uid, {
            employeeId: 'michael',
            category: 'project_context',
            content: `Led project "${title}". ${synthesis.summary}`,
            keywords: ['project', title.split(' ')[0]?.toLowerCase() || 'report', 'michael'],
            importance: 8,
          });

          await logActivity(
            uid,
            'michael',
            'Michael',
            'report_filed',
            `Compiled final executive report for project "${title}".`,
            repId
          );
          soundFX.playTaskComplete();
          showNotice(`Project "${title}" completed! Michael filed the final executive report.`);
        }

        await updateEmployeeLiveState(uid, 'michael', {
          state: 'Idle',
          availability: 'Available',
          currentTaskId: '',
          currentActivity: `Delivered final report for ${title}`,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Project orchestration failed.';
        showNotice(msg, 'error');
        await updateEmployeeLiveState(uid, 'michael', {
          state: 'Idle',
          availability: 'Available',
          currentActivity: 'Ready for next directive',
        });
      } finally {
        setOrchestrating(false);
      }
    },
    [user, orchestrating, runTaskAutonomous, showBubble, showNotice]
  );

  // --- Meeting Room Orchestration ---
  const handleStartMeeting = useCallback(
    async (title: string, agenda: string, participantIds: string[]): Promise<string> => {
      if (!user) return '';
      setMeetingBusy(true);
      const uid = user.uid;
      const companyName = profileRef.current?.companyName || 'Aether Works Studio';
      const hostId = participantIds.includes('michael') ? 'michael' : participantIds[0] || 'michael';

      try {
        const meetingId = await createMeetingDoc(uid, {
          title,
          agenda,
          hostAgentId: hostId,
          participantIds,
        });

        // Move all invited AI employees into the Meeting Room on the 2D Canvas!
        for (const pid of participantIds) {
          await updateEmployeeLiveState(uid, pid, {
            state: 'Meeting',
            availability: 'In Meeting',
            currentActivity: `In meeting: ${title}`,
          });
        }
        soundFX.playMeetingBell();
        await logActivity(uid, hostId, 'Michael', 'meeting_started', `Convened meeting "${title}" with ${participantIds.length} attendees.`, meetingId);

        // Host delivers opening turn
        const hostEmp = employeesRef.current.find((e) => e.id === hostId) || employeesRef.current[0];
        if (hostEmp) {
          const opening = await callMeetingTurnApi({
            meetingTitle: title,
            agenda,
            companyName,
            speaker: hostEmp,
            turnType: 'opening',
            transcript: [],
            speakerTasks: tasksRef.current.filter((t) => t.assignedAgentId === hostEmp.id).slice(0, 5),
            speakerMemories: retrieveRelevantMemories(memoriesRef.current, hostEmp.id, `${title} ${agenda}`, 4),
          });
          await addMeetingTurnDoc(uid, meetingId, {
            speakerId: hostEmp.id,
            speakerName: hostEmp.name,
            speakerRole: hostEmp.position,
            content: opening.content,
            turnType: 'opening',
          });
          showBubble(hostEmp.id, opening.content.slice(0, 34));
        }

        return meetingId;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to start meeting.';
        showNotice(msg, 'error');
        return '';
      } finally {
        setMeetingBusy(false);
      }
    },
    [user, showBubble, showNotice]
  );

  const handleNextMeetingTurn = useCallback(
    async (meeting: Meeting, currentTurns: MeetingTurn[]) => {
      if (!user || meetingBusy) return;
      setMeetingBusy(true);
      const uid = user.uid;
      const companyName = profileRef.current?.companyName || 'Aether Works Studio';
      try {
        const participants = meeting.participantIds.length > 0 ? meeting.participantIds : ['michael'];
        const speakerId = participants[currentTurns.length % participants.length];
        const speaker = employeesRef.current.find((e) => e.id === speakerId) || employeesRef.current[0];
        if (!speaker) return;

        const turnTypes: Array<'report' | 'opinion' | 'question' | 'response'> = [
          'report',
          'opinion',
          'response',
          'question',
        ];
        const turnType = turnTypes[currentTurns.length % turnTypes.length];

        const result = await callMeetingTurnApi({
          meetingTitle: meeting.title,
          agenda: meeting.agenda,
          companyName,
          speaker,
          turnType,
          transcript: currentTurns.map((t) => ({
            speakerName: t.speakerName,
            speakerRole: t.speakerRole,
            content: t.content,
          })),
          speakerTasks: tasksRef.current
            .filter((t) => t.assignedAgentId === speaker.id)
            .slice(0, 5)
            .map((t) => ({ title: t.title, status: t.status })),
          speakerMemories: retrieveRelevantMemories(
            memoriesRef.current,
            speaker.id,
            `${meeting.title} ${meeting.agenda}`,
            4
          ).map((m) => ({ content: m.content })),
        });

        await addMeetingTurnDoc(uid, meeting.id, {
          speakerId: speaker.id,
          speakerName: speaker.name,
          speakerRole: speaker.position,
          content: result.content,
          turnType,
        });
        showBubble(speaker.id, result.content.slice(0, 34));
        soundFX.playMessage();
      } catch (err) {
        showNotice(err instanceof Error ? err.message : 'Meeting turn failed.', 'error');
      } finally {
        setMeetingBusy(false);
      }
    },
    [user, meetingBusy, showBubble, showNotice]
  );

  const handleDirectorSpeak = useCallback(
    async (meeting: Meeting, message: string) => {
      if (!user) return;
      await addMeetingTurnDoc(user.uid, meeting.id, {
        speakerId: 'director',
        speakerName: profileRef.current?.displayName || 'Director',
        speakerRole: 'Director',
        content: message,
        turnType: 'director',
      });
      soundFX.playMessage();
    },
    [user]
  );

  const handleConcludeMeeting = useCallback(
    async (meeting: Meeting, currentTurns: MeetingTurn[]) => {
      if (!user || meetingBusy) return;
      setMeetingBusy(true);
      const uid = user.uid;
      const companyName = profileRef.current?.companyName || 'Aether Works Studio';
      try {
        const host =
          employeesRef.current.find((e) => e.id === meeting.hostAgentId) ||
          employeesRef.current.find((e) => e.id === 'michael') ||
          employeesRef.current[0];

        const closing = await callMeetingTurnApi({
          meetingTitle: meeting.title,
          agenda: meeting.agenda,
          companyName,
          speaker: host,
          turnType: 'closing',
          transcript: currentTurns.map((t) => ({
            speakerName: t.speakerName,
            speakerRole: t.speakerRole,
            content: t.content,
          })),
          speakerTasks: [],
          speakerMemories: [],
        });

        await addMeetingTurnDoc(uid, meeting.id, {
          speakerId: host.id,
          speakerName: host.name,
          speakerRole: host.position,
          content: closing.content,
          turnType: 'closing',
        });

        const decisions = closing.decisions.length > 0 ? closing.decisions : ['Follow up on assigned action items.'];
        const summary = closing.summary || closing.content;

        await completeMeetingDoc(uid, meeting.id, decisions, summary);

        // Save meeting minutes as a formal report
        const minutesMd = `# Meeting Minutes: ${meeting.title}\n\n## Agenda\n${meeting.agenda}\n\n## Summary\n${summary}\n\n## Decisions\n${decisions.map((d, i) => `${i + 1}. ${d}`).join('\n')}`;
        await createReportDoc(uid, {
          title: `Meeting Minutes: ${meeting.title}`,
          authorAgentId: host.id,
          authorName: host.name,
          summary,
          content: minutesMd,
        });

        // Release participants back to desks
        for (const pid of meeting.participantIds) {
          await updateEmployeeLiveState(uid, pid, {
            state: 'Idle',
            availability: 'Available',
            currentActivity: `Returned from meeting: ${meeting.title}`,
          });
        }

        await logActivity(
          uid,
          host.id,
          host.name,
          'meeting_completed',
          `Concluded "${meeting.title}" and saved formal meeting minutes.`,
          meeting.id
        );
        soundFX.playTaskComplete();
      } catch (err) {
        showNotice(err instanceof Error ? err.message : 'Unable to conclude meeting.', 'error');
      } finally {
        setMeetingBusy(false);
      }
    },
    [user, meetingBusy, showNotice]
  );

  // --- Direct Task Assignment ---
  const handleAssignTask = useCallback(
    async (data: {
      title: string;
      description: string;
      assignedAgentId: string;
      priority: TaskPriority;
      deadline: string;
      runNow: boolean;
    }) => {
      if (!user) return;
      const uid = user.uid;
      const taskId = await createTaskDoc(uid, {
        title: data.title,
        description: data.description,
        assignedAgentId: data.assignedAgentId,
        createdBy: 'director',
        priority: data.priority,
        deadline: data.deadline,
      });

      const emp = employeesRef.current.find((e) => e.id === data.assignedAgentId);
      await logActivity(
        uid,
        'director',
        profileRef.current?.displayName || 'Director',
        'task_created',
        `Assigned "${data.title}" to ${emp?.name ?? data.assignedAgentId}.`,
        taskId
      );

      if (data.runNow) {
        const taskObj: Task = {
          id: taskId,
          ownerId: uid,
          projectId: '',
          title: data.title,
          description: data.description,
          assignedAgentId: data.assignedAgentId,
          createdBy: 'director',
          priority: data.priority,
          status: 'Assigned',
          deadline: data.deadline,
          progress: 0,
          planSteps: [],
          output: '',
          evaluation: '',
          errorInfo: '',
        };
        void runTaskAutonomous(taskObj);
      }
    },
    [user, runTaskAutonomous]
  );

  // --- Direct Chat Handler (Converses + Auto-Detects Tasks, Projects & Meetings) ---
  const handleSendChat = useCallback(
    async (employee: Employee, text: string) => {
      if (!user || chatBusy) return;
      setChatBusy(true);
      const uid = user.uid;
      const convId = `direct_${employee.id}`;
      const companyName = profileRef.current?.companyName || 'Aether Works Studio';

      try {
        await createMessageDoc(uid, {
          conversationId: convId,
          senderId: 'director',
          senderName: profileRef.current?.displayName || 'Director',
          recipientId: employee.id,
          content: text,
          messageType: 'direct',
        });

        if (employee.state === 'Idle') {
          await updateEmployeeLiveState(uid, employee.id, {
            state: 'Talking',
            currentActivity: 'Speaking with Director',
          });
        }

        const relevantMems = retrieveRelevantMemories(memoriesRef.current, employee.id, text, 6).map((m) => ({
          category: m.category,
          content: m.content,
        }));
        const empActiveTasks = tasksRef.current
          .filter((t) => t.assignedAgentId === employee.id && t.status !== 'Cancelled')
          .slice(0, 6)
          .map((t) => ({ id: t.id, title: t.title, status: t.status, progress: t.progress }));
        const recent = messagesRef.current
          .filter((m) => m.conversationId === convId)
          .slice(-8)
          .map((m) => ({ senderName: m.senderName, content: m.content }));

        const aiResult = await callEmployeeChatApi({
          agent: employee,
          directorMessage: text,
          companyName,
          memories: relevantMems,
          activeTasks: empActiveTasks,
          recentMessages: recent,
          teamDirectory: employeesRef.current.map((e) => ({ id: e.id, name: e.name, position: e.position })),
        });

        await createMessageDoc(uid, {
          conversationId: convId,
          senderId: employee.id,
          senderName: employee.name,
          recipientId: 'director',
          content: aiResult.reply,
          messageType: 'direct',
        });

        showBubble(employee.id, aiResult.reply.slice(0, 34));
        soundFX.playMessage();

        if (aiResult.newMemoryContent) {
          await createMemoryDoc(uid, {
            employeeId: employee.id,
            category: 'conversation',
            content: aiResult.newMemoryContent,
            keywords: aiResult.newMemoryKeywords.length ? aiResult.newMemoryKeywords : [employee.id],
            importance: 6,
          });
          await logActivity(uid, employee.id, employee.name, 'memory_saved', 'Saved new directive to long-term memory.');
        }

        if (employee.state === 'Idle' || employee.state === 'Talking') {
          await updateEmployeeLiveState(uid, employee.id, {
            state: 'Idle',
            currentActivity: 'Ready at desk',
          });
        }

        // Autonomous action triggers from chat!
        if (aiResult.shouldStartMeeting && aiResult.meetingTitle) {
          const invitees =
            aiResult.meetingParticipantIds.length > 0
              ? aiResult.meetingParticipantIds
              : ['michael', 'sarah', 'david', 'emma'];
          showNotice(`${employee.name} is convening "${aiResult.meetingTitle}" in the Meeting Room.`);
          void handleStartMeeting(
            aiResult.meetingTitle,
            aiResult.meetingAgenda || text,
            invitees
          );
        } else if (aiResult.shouldCreateTask && aiResult.isMultiAgentProject && aiResult.taskTitle) {
          showNotice(`Michael is launching multi-agent project "${aiResult.taskTitle}".`);
          void handleLaunchProject(aiResult.taskTitle, aiResult.taskDescription || text);
        } else if (aiResult.shouldCreateTask && aiResult.taskTitle) {
          showNotice(`Task "${aiResult.taskTitle}" assigned and running autonomously.`);
          void handleAssignTask({
            title: aiResult.taskTitle,
            description: aiResult.taskDescription || text,
            assignedAgentId: aiResult.taskAssigneeId || employee.id,
            priority: aiResult.taskPriority,
            deadline: '',
            runNow: true,
          });
        }
      } catch (err) {
        showNotice(err instanceof Error ? err.message : 'Unable to reach AI employee.', 'error');
      } finally {
        setChatBusy(false);
      }
    },
    [user, chatBusy, showBubble, showNotice, handleStartMeeting, handleLaunchProject, handleAssignTask]
  );

  // --- Computed Values ---
  const selectedEmployee = useMemo(
    () => employees.find((e) => e.id === selectedEmployeeId) ?? null,
    [employees, selectedEmployeeId]
  );

  const activeTaskCount = useMemo(
    () => tasks.filter((t) => ['Pending', 'Assigned', 'In Progress', 'Waiting', 'Review'].includes(t.status)).length,
    [tasks]
  );

  const activeMeetingCount = useMemo(
    () => meetings.filter((m) => m.status === 'In Progress').length,
    [meetings]
  );

  const latestActivity = activities[0];

  const handleSelectEmployeeFromUI = useCallback((empId: string) => {
    soundFX.playSelect();
    setSelectedEmployeeId(empId);
    setFocusEmployeeId(empId);
    setActiveTab('office');
  }, []);

  const handleEscapeMenu = useCallback(() => {
    if (showNewTaskModal) {
      setShowNewTaskModal(false);
    } else if (selectedObject) {
      setSelectedObject(null);
    } else if (selectedEmployeeId) {
      setSelectedEmployeeId(null);
    } else {
      setActiveTab((prev) => (prev === 'office' ? 'tasks' : 'office'));
    }
  }, [showNewTaskModal, selectedObject, selectedEmployeeId]);

  const handleBrewCoffee = useCallback(async () => {
    soundFX.playCoffee();
    showNotice('Fresh espresso brewed in the Pantry!');
    if (user) {
      await logActivity(
        user.uid,
        'director',
        profileRef.current?.displayName || 'Director',
        'office_event',
        'Brewed fresh artisan espresso in the Pantry.'
      );
    }
  }, [user, showNotice]);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#121620] text-sm text-[#94A3B8]">
        Loading AI Virtual Office...
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#121620] text-[#ECEFF4]">
      <OfficeHeader
        companyName={profile?.companyName || 'AI Virtual Office'}
        activeTab={activeTab}
        onSelectTab={(t) => {
          soundFX.playSelect();
          setActiveTab(t);
        }}
        onOpenNewTask={() => {
          soundFX.playSelect();
          setShowNewTaskModal(true);
        }}
        muted={muted}
        onToggleMute={() => {
          const next = !muted;
          setMuted(next);
          soundFX.setMuted(next);
        }}
        onSignOut={() => void signOut(auth)}
        activeTaskCount={activeTaskCount}
        activeMeetingCount={activeMeetingCount}
      />

      {/* Non-blocking contextual notification banner */}
      {bannerNotice && (
        <div
          className={`flex items-center justify-between gap-3 border-b px-5 py-2 text-xs ${
            bannerNotice.tone === 'error'
              ? 'border-[#F87171]/30 bg-[#2C161D] text-[#FECACA]'
              : 'border-[#E5A93C]/30 bg-[#221D15] text-[#FDE68A]'
          }`}
        >
          <div className="flex items-center gap-2">
            {bannerNotice.tone === 'error' && <AlertCircle className="h-4 w-4 shrink-0" />}
            <span>{bannerNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerNotice(null)}
            className="text-current opacity-70 hover:opacity-100"
            aria-label="Dismiss notice"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {!workspaceReady ? (
          <div className="flex flex-1 items-center justify-center text-sm text-[#94A3B8]">
            Preparing your virtual office floor and autonomous team...
          </div>
        ) : activeTab === 'office' ? (
          <>
            {/* Collapsible Employee Roster Sidebar */}
            <aside
              className={`relative hidden flex-col border-r border-white/10 bg-[#151A26] transition-[width] duration-200 md:flex shrink-0 ${
                sidebarOpen ? 'w-[256px]' : 'w-12'
              }`}
            >
              <div className="flex items-center justify-between border-b border-white/10 px-3 py-2.5">
                {sidebarOpen && (
                  <span className="text-xs font-semibold text-[#CBD5E1]">
                    AI Employees ({employees.length})
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setSidebarOpen((o) => !o)}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-[#94A3B8] hover:bg-white/10 hover:text-white"
                  title={sidebarOpen ? 'Collapse roster' : 'Expand roster'}
                  aria-label={sidebarOpen ? 'Collapse roster' : 'Expand roster'}
                >
                  {sidebarOpen ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </button>
              </div>

              <div className="flex-1 divide-y divide-white/[0.06] overflow-y-auto">
                {employees.map((emp) => {
                  const isSel = selectedEmployeeId === emp.id;
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => handleSelectEmployeeFromUI(emp.id)}
                      className={`flex w-full items-center gap-3 px-3 py-3 text-left transition-colors ${
                        isSel ? 'bg-[#222B3F]' : 'hover:bg-white/[0.04]'
                      }`}
                    >
                      <PortraitAvatar agentId={emp.id} name={emp.name} size="sm" />
                      {sidebarOpen && (
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="truncate text-sm font-semibold text-white">{emp.name}</span>
                            <span className={`text-[11px] font-medium shrink-0 ${stateAccentText(emp.state)}`}>
                              {emp.state}
                            </span>
                          </div>
                          <p className="truncate text-xs text-[#94A3B8]">{emp.position}</p>
                          <p className="mt-0.5 truncate text-[11px] text-[#64748B]">{emp.currentActivity}</p>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {sidebarOpen && (
                <div className="border-t border-white/10 p-3 text-[11px] leading-relaxed text-[#7C8BA1]">
                  Click an employee or walk up and press <strong className="text-[#CBD5E1]">E</strong> to chat, assign
                  tasks, or inspect memory.
                </div>
              )}
            </aside>

            {/* Primary 2D Pixel Art Office Canvas */}
            <main className="relative min-w-0 flex-1">
              <OfficeCanvas
                employees={employees}
                tasks={tasks}
                selectedEmployeeId={selectedEmployeeId}
                focusEmployeeId={focusEmployeeId}
                activeSpeechBubbles={speechBubbles}
                onSelectEmployee={(id) => {
                  setSelectedEmployeeId(id);
                  setFocusEmployeeId(id);
                }}
                onInteractObject={(obj) => setSelectedObject(obj)}
                onOpenMenu={handleEscapeMenu}
              />
            </main>

            {/* Contextual Employee Inspector & Chat Drawer */}
            {selectedEmployee && (
              <EmployeeDrawer
                employee={selectedEmployee}
                messages={messages}
                tasks={tasks}
                memories={memories}
                chatBusy={chatBusy}
                onClose={() => setSelectedEmployeeId(null)}
                onSendChat={handleSendChat}
                onAssignTask={handleAssignTask}
                onRunTask={async (t) => {
                  await runTaskAutonomous(t);
                }}
                onAddMemory={async (empId, cat, content, kw) => {
                  await createMemoryDoc(user.uid, {
                    employeeId: empId,
                    category: cat as MemoryCategory,
                    content,
                    keywords: kw,
                    importance: 7,
                  });
                }}
                onDeleteMemory={async (memId) => {
                  await deleteMemoryDoc(user.uid, memId);
                }}
                onOpenReportByTask={(taskId) => {
                  const found = reports.find((r) => r.taskId === taskId);
                  if (found) setInitialReportId(found.id);
                  setActiveTab('reports');
                }}
              />
            )}
          </>
        ) : activeTab === 'tasks' ? (
          <TaskDashboard
            employees={employees}
            tasks={tasks}
            onOpenNewTask={() => setShowNewTaskModal(true)}
            onRunTask={async (t) => {
              await runTaskAutonomous(t);
            }}
            onCancelTask={(id) => cancelTaskDoc(user.uid, id)}
            onDeleteTask={(id) => deleteTaskDoc(user.uid, id)}
            onSelectEmployee={handleSelectEmployeeFromUI}
          />
        ) : activeTab === 'projects' ? (
          <ProjectDashboard
            employees={employees}
            projects={projects}
            tasks={tasks}
            orchestrating={orchestrating}
            onLaunchProject={handleLaunchProject}
            onRunTask={async (t) => {
              await runTaskAutonomous(t);
            }}
          />
        ) : activeTab === 'meetings' ? (
          <MeetingRoomPanel
            userId={user.uid}
            employees={employees}
            meetings={meetings}
            meetingBusy={meetingBusy}
            onStartMeeting={handleStartMeeting}
            onNextTurn={handleNextMeetingTurn}
            onDirectorSpeak={handleDirectorSpeak}
            onConcludeMeeting={handleConcludeMeeting}
          />
        ) : activeTab === 'reports' ? (
          <ReportsView reports={reports} initialReportId={initialReportId} />
        ) : (
          <LogsView
            activities={activities}
            messages={messages}
            companyName={profile?.companyName || 'Aether Works Studio'}
            onUpdateCompanyName={async (name) => {
              await updateCompanyName(user.uid, name);
              showNotice(`Company renamed to "${name}".`);
            }}
          />
        )}
      </div>

      {/* Slim Bottom Office Activity & Controls Strip */}
      <footer className="flex h-9 shrink-0 items-center justify-between gap-4 border-t border-white/10 bg-[#151A26] px-4 text-xs text-[#94A3B8]">
        <button
          type="button"
          onClick={() => setActiveTab('logs')}
          className="flex min-w-0 items-center gap-2 truncate text-left transition-colors hover:text-white"
        >
          <span className="font-medium text-[#E5A93C] shrink-0">Latest:</span>
          <span className="truncate">
            {latestActivity ? `${latestActivity.actorName} · ${latestActivity.message}` : 'Office ready for instructions.'}
          </span>
        </button>

        <div className="hidden items-center gap-2 text-[11px] text-[#64748B] lg:flex whitespace-nowrap shrink-0">
          <span>WASD Move</span>
          <span aria-hidden="true">·</span>
          <span>Click Select / Walk</span>
          <span aria-hidden="true">·</span>
          <span>E Interact</span>
          <span aria-hidden="true">·</span>
          <span>ESC Dashboard</span>
        </div>
      </footer>

      {/* Modals */}
      {showNewTaskModal && (
        <NewTaskModal
          employees={employees}
          initialAgentId={selectedEmployeeId ?? undefined}
          onClose={() => setShowNewTaskModal(false)}
          onSubmit={handleAssignTask}
        />
      )}

      {selectedObject && (
        <ObjectInspectorModal
          object={selectedObject}
          onClose={() => setSelectedObject(null)}
          onNavigate={(tab) => setActiveTab(tab)}
          onBrewCoffee={() => void handleBrewCoffee()}
          onSelectEmployee={handleSelectEmployeeFromUI}
        />
      )}
    </div>
  );
}
