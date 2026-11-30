import React, { useEffect, useRef, useState } from 'react';
import { X, Send, Play, Plus, Trash2, FileText, Brain, MessageSquare, ClipboardList } from 'lucide-react';
import type { ChatMessage, Employee, Memory, MemoryCategory, Task, TaskPriority } from '../types/office';
import { PortraitAvatar } from './PortraitAvatar';
import { SimpleMarkdown } from './SimpleMarkdown';

interface EmployeeDrawerProps {
  employee: Employee;
  messages: ChatMessage[];
  tasks: Task[];
  memories: Memory[];
  chatBusy: boolean;
  onClose: () => void;
  onSendChat: (employee: Employee, text: string) => Promise<void>;
  onAssignTask: (data: {
    title: string;
    description: string;
    assignedAgentId: string;
    priority: TaskPriority;
    deadline: string;
    runNow: boolean;
  }) => Promise<void>;
  onRunTask: (task: Task) => Promise<void>;
  onAddMemory: (employeeId: string, category: MemoryCategory, content: string, keywords: string[]) => Promise<void>;
  onDeleteMemory: (memoryId: string) => Promise<void>;
  onOpenReportByTask: (taskId: string) => void;
}

type DrawerTab = 'chat' | 'assign' | 'history' | 'memory';

const QUICK_PROMPTS: Record<string, string[]> = {
  alex: [
    'Prepare a structured daily executive schedule for our product launch week.',
    'Summarize our current office status and route priorities to the team.',
  ],
  sarah: [
    'Research the top 3 trends and competitors in autonomous AI workspace tools.',
    'Compare pricing models for B2B virtual office platforms.',
  ],
  david: [
    'Design a resilient WebSocket event architecture for real-time multi-agent status.',
    'Review technical risks and recommend a database indexing strategy for tasks and memories.',
  ],
  emma: [
    'Create a go-to-market positioning and launch campaign for AI Virtual Office.',
    'Define our 3 core user personas and key messaging angles.',
  ],
  michael: [
    'Create a full business analysis project for our AI Virtual Office product with the team.',
    'Hold a team meeting to align on our website and product launch roadmap.',
  ],
};

function getStateColor(state: Employee['state']): string {
  switch (state) {
    case 'Working':
      return 'text-[#4ADE80]';
    case 'Thinking':
      return 'text-[#38BDF8]';
    case 'Meeting':
      return 'text-[#C4B5FD]';
    case 'Talking':
      return 'text-[#FBBF24]';
    case 'Walking':
      return 'text-[#93C5FD]';
    case 'Error':
      return 'text-[#F87171]';
    default:
      return 'text-[#94A3B8]';
  }
}

export const EmployeeDrawer: React.FC<EmployeeDrawerProps> = ({
  employee,
  messages,
  tasks,
  memories,
  chatBusy,
  onClose,
  onSendChat,
  onAssignTask,
  onRunTask,
  onAddMemory,
  onDeleteMemory,
  onOpenReportByTask,
}) => {
  const [tab, setTab] = useState<DrawerTab>('chat');
  const [chatText, setChatText] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('High');
  const [taskDeadline, setTaskDeadline] = useState('');
  const [runNow, setRunNow] = useState(true);
  const [assignBusy, setAssignBusy] = useState(false);

  const [memCategory, setMemCategory] = useState<MemoryCategory>('important_findings');
  const [memContent, setMemContent] = useState('');
  const [memKeywords, setMemKeywords] = useState('');
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);

  const empMessages = messages.filter(
    (m) =>
      m.conversationId === `direct_${employee.id}` ||
      (m.messageType === 'inter_agent' && (m.senderId === employee.id || m.recipientId === employee.id))
  );
  const empTasks = tasks.filter((t) => t.assignedAgentId === employee.id);
  const empMemories = memories.filter((m) => m.employeeId === employee.id);
  const activeTask = empTasks.find((t) => t.id === employee.currentTaskId);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [empMessages.length, tab, employee.id]);

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed || chatBusy) return;
    setChatText('');
    await onSendChat(employee, trimmed);
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || !taskDesc.trim() || assignBusy) return;
    setAssignBusy(true);
    try {
      await onAssignTask({
        title: taskTitle.trim(),
        description: taskDesc.trim(),
        assignedAgentId: employee.id,
        priority: taskPriority,
        deadline: taskDeadline.trim(),
        runNow,
      });
      setTaskTitle('');
      setTaskDesc('');
      setTaskDeadline('');
      setTab('history');
    } finally {
      setAssignBusy(false);
    }
  };

  const handleMemorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memContent.trim()) return;
    const kw = memKeywords
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    await onAddMemory(employee.id, memCategory, memContent.trim(), kw.length ? kw : [employee.id, memCategory]);
    setMemContent('');
    setMemKeywords('');
  };

  const suggestions = QUICK_PROMPTS[employee.id] || QUICK_PROMPTS.michael;

  return (
    <aside className="flex h-full w-full flex-col border-l border-white/10 bg-[#171C29] sm:w-[410px] shrink-0">
      {/* Header Profile */}
      <div className="border-b border-white/10 p-4">
        <div className="flex items-start gap-3.5">
          <PortraitAvatar agentId={employee.id} name={employee.name} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="truncate font-display text-lg font-semibold text-white">{employee.name}</h2>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Close panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#94A3B8]">
              <span className="font-medium text-[#CBD5E1]">{employee.position}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-medium ${getStateColor(employee.state)}`}>{employee.state}</span>
              <span aria-hidden="true">·</span>
              <span>{employee.availability}</span>
            </div>
            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#8E9EB3]">{employee.personality}</p>
          </div>
        </div>

        {/* Clean Unboxed Skills Line */}
        <p className="mt-3 text-xs text-[#7C8BA1]">
          <span className="font-medium text-[#94A3B8]">Skills: </span>
          {employee.skills.join(' · ')}
        </p>

        {/* Live Current Activity & Task Strip */}
        <div className="mt-3 border-t border-white/[0.07] pt-2.5 text-xs">
          <div className="flex items-center justify-between gap-2 text-[#94A3B8]">
            <span className="truncate">
              <span className="text-[#7C8BA1]">Activity: </span>
              <span className="text-[#E2E8F0]">{employee.currentActivity || 'Stationed at desk'}</span>
            </span>
            {activeTask && (
              <span className="font-mono text-[#4ADE80] tabular-nums shrink-0">{activeTask.progress}%</span>
            )}
          </div>
        </div>

        {/* Segmented Drawer Tabs */}
        <div className="mt-3 grid grid-cols-4 gap-1 rounded-lg bg-[#111520] p-1">
          {(
            [
              { id: 'chat', label: 'Chat', icon: MessageSquare },
              { id: 'assign', label: 'Assign', icon: Plus },
              { id: 'history', label: `Work (${empTasks.length})`, icon: ClipboardList },
              { id: 'memory', label: `Memory`, icon: Brain },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active ? 'bg-[#252E42] text-white' : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Body */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {tab === 'chat' && (
          <>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {empMessages.length === 0 && (
                <div className="space-y-3 py-2">
                  <p className="text-xs leading-relaxed text-[#94A3B8]">
                    Speak directly with {employee.name}. Give instructions to automatically create and run tasks,
                    launch multi-agent projects, or convene a meeting.
                  </p>
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-[#CBD5E1]">Suggested directives</p>
                    {suggestions.map((prompt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={chatBusy}
                        onClick={() => void onSendChat(employee, prompt)}
                        className="block w-full rounded-lg border border-white/10 bg-[#1D2434] px-3 py-2 text-left text-xs leading-relaxed text-[#CBD5E1] transition-colors hover:border-[#E5A93C]/50 hover:text-white disabled:opacity-50"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {empMessages.map((msg) => {
                const isDirector = msg.senderId === 'director';
                const isInterAgent = msg.messageType === 'inter_agent';
                return (
                  <div key={msg.id} className={`flex flex-col ${isDirector ? 'items-end' : 'items-start'}`}>
                    <div className="mb-1 flex items-center gap-1.5 text-[11px] text-[#7C8BA1]">
                      <span className="font-medium text-[#CBD5E1]">{msg.senderName}</span>
                      {isInterAgent && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#A78BFA]">Inter-Agent Handoff</span>
                        </>
                      )}
                    </div>
                    <div
                      className={`max-w-[90%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                        isDirector
                          ? 'bg-[#E5A93C] text-[#121620] font-medium'
                          : isInterAgent
                            ? 'border border-[#A78BFA]/30 bg-[#1F2438] text-[#E2E8F0]'
                            : 'border border-white/10 bg-[#202739] text-[#ECEFF4]'
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                );
              })}

              {chatBusy && (
                <div className="text-xs text-[#38BDF8]">
                  {employee.name} is thinking and reviewing workspace memory...
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleChatSubmit} className="border-t border-white/10 p-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder={`Message ${employee.name}...`}
                  disabled={chatBusy}
                  className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#111520] px-3 py-2 text-sm text-white placeholder-[#64748B] focus:border-[#E5A93C] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!chatText.trim() || chatBusy}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E5A93C] text-[#121620] transition-colors hover:bg-[#F0B84D] disabled:opacity-40"
                  aria-label="Send message"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </form>
          </>
        )}

        {tab === 'assign' && (
          <form onSubmit={handleAssignSubmit} className="flex-1 space-y-4 overflow-y-auto p-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">Task Title</label>
              <input
                type="text"
                required
                maxLength={180}
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder={`e.g., Prepare ${employee.position.toLowerCase()} deliverable`}
                className="w-full rounded-lg border border-white/10 bg-[#111520] px-3 py-2 text-sm text-white placeholder-[#64748B] focus:border-[#E5A93C] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">Instructions &amp; Scope</label>
              <textarea
                required
                rows={4}
                maxLength={2500}
                value={taskDesc}
                onChange={(e) => setTaskDesc(e.target.value)}
                placeholder="Describe the objective, required sections, or constraints..."
                className="w-full rounded-lg border border-white/10 bg-[#111520] px-3 py-2 text-sm text-white placeholder-[#64748B] focus:border-[#E5A93C] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">Priority</label>
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                  className="w-full rounded-lg border border-white/10 bg-[#111520] px-3 py-2 text-sm text-white focus:border-[#E5A93C] focus:outline-none"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">Deadline (Optional)</label>
                <input
                  type="text"
                  maxLength={64}
                  value={taskDeadline}
                  onChange={(e) => setTaskDeadline(e.target.value)}
                  placeholder="Today 5:00 PM"
                  className="w-full rounded-lg border border-white/10 bg-[#111520] px-3 py-2 text-sm text-white placeholder-[#64748B] focus:border-[#E5A93C] focus:outline-none"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-[#CBD5E1]">
              <input
                type="checkbox"
                checked={runNow}
                onChange={(e) => setRunNow(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-[#111520] accent-[#E5A93C]"
              />
              <span>Start autonomous execution immediately</span>
            </label>

            <button
              type="submit"
              disabled={assignBusy || !taskTitle.trim() || !taskDesc.trim()}
              className="w-full rounded-lg bg-[#E5A93C] px-4 py-2.5 text-sm font-semibold text-[#121620] transition-colors hover:bg-[#F0B84D] disabled:opacity-50"
            >
              {assignBusy ? 'Assigning...' : `Assign Task to ${employee.name}`}
            </button>
          </form>
        )}

        {tab === 'history' && (
          <div className="flex-1 divide-y divide-white/[0.08] overflow-y-auto p-4">
            {empTasks.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-[#94A3B8]">No tasks assigned to {employee.name} yet.</p>
                <button
                  type="button"
                  onClick={() => setTab('assign')}
                  className="mt-3 rounded-lg bg-[#252E42] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#313D56]"
                >
                  Assign First Task
                </button>
              </div>
            ) : (
              empTasks.map((task) => {
                const isExpanded = expandedTaskId === task.id;
                return (
                  <div key={task.id} className="py-3.5 first:pt-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-semibold text-white">{task.title}</h4>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#94A3B8]">
                          <span>{task.status}</span>
                          <span aria-hidden="true">·</span>
                          <span>{task.priority}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{task.progress}%</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {(task.status === 'Assigned' || task.status === 'Pending' || task.status === 'Failed') && (
                          <button
                            type="button"
                            onClick={() => void onRunTask(task)}
                            className="inline-flex items-center gap-1 rounded-md bg-[#E5A93C] px-2.5 py-1.5 text-xs font-semibold text-[#121620] hover:bg-[#F0B84D]"
                          >
                            <Play className="h-3 w-3" />
                            <span>{task.status === 'Failed' ? 'Retry' : 'Run'}</span>
                          </button>
                        )}
                        {task.output && (
                          <button
                            type="button"
                            onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
                            className="inline-flex items-center gap-1 rounded-md bg-[#252E42] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#313D56]"
                          >
                            <FileText className="h-3 w-3" />
                            <span>{isExpanded ? 'Hide' : 'Output'}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {task.planSteps.length > 0 && (
                      <ol className="mt-2.5 space-y-1 text-xs text-[#94A3B8]">
                        {task.planSteps.map((step, i) => (
                          <li key={i} className="flex gap-2">
                            <span className="font-mono text-[#E5A93C] tabular-nums">{i + 1}.</span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    )}

                    {task.errorInfo && (
                      <p className="mt-2 text-xs text-[#F87171]">Error: {task.errorInfo}</p>
                    )}

                    {isExpanded && task.output && (
                      <div className="mt-3 rounded-lg border border-white/10 bg-[#111520] p-3">
                        <SimpleMarkdown content={task.output} />
                        {task.evaluation && (
                          <p className="mt-3 border-t border-white/10 pt-2 text-xs text-[#94A3B8]">
                            <span className="font-medium text-[#CBD5E1]">Self-Evaluation: </span>
                            {task.evaluation}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenReportByTask(task.id)}
                          className="mt-3 text-xs font-medium text-[#E5A93C] hover:underline"
                        >
                          Open Full Report View
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'memory' && (
          <div className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 divide-y divide-white/[0.07] overflow-y-auto p-4">
              {empMemories.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#94A3B8]">No memories stored yet.</p>
              ) : (
                empMemories.map((mem) => (
                  <div key={mem.id} className="py-3 first:pt-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-[11px] font-medium text-[#94A3B8]">
                        {mem.category.replace('_', ' ')} · Importance{' '}
                        <span className="font-mono tabular-nums text-[#CBD5E1]">{mem.importance}/10</span>
                      </div>
                      {mem.category !== 'identity' && (
                        <button
                          type="button"
                          onClick={() => void onDeleteMemory(mem.id)}
                          className="text-[#64748B] hover:text-[#F87171]"
                          title="Delete memory"
                          aria-label="Delete memory"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#E2E8F0]">{mem.content}</p>
                    {mem.keywords.length > 0 && (
                      <p className="mt-1 text-[11px] text-[#64748B]">{mem.keywords.join(' · ')}</p>
                    )}
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleMemorySubmit} className="space-y-2 border-t border-white/10 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#CBD5E1]">Record Persistent Memory</span>
                <select
                  value={memCategory}
                  onChange={(e) => setMemCategory(e.target.value as MemoryCategory)}
                  className="rounded border border-white/10 bg-[#111520] px-2 py-1 text-xs text-white focus:border-[#E5A93C] focus:outline-none"
                >
                  <option value="important_findings">Important Finding</option>
                  <option value="project_context">Project Context</option>
                  <option value="role_knowledge">Role Knowledge</option>
                  <option value="task_history">Task History</option>
                </select>
              </div>
              <textarea
                rows={2}
                value={memContent}
                onChange={(e) => setMemContent(e.target.value)}
                placeholder={`Add durable knowledge for ${employee.name}...`}
                className="w-full rounded-lg border border-white/10 bg-[#111520] px-3 py-2 text-xs text-white placeholder-[#64748B] focus:border-[#E5A93C] focus:outline-none"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={memKeywords}
                  onChange={(e) => setMemKeywords(e.target.value)}
                  placeholder="Keywords (comma separated)"
                  className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#111520] px-2.5 py-1.5 text-xs text-white placeholder-[#64748B] focus:border-[#E5A93C] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!memContent.trim()}
                  className="rounded-lg bg-[#252E42] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#313D56] disabled:opacity-40 whitespace-nowrap"
                >
                  Save Memory
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </aside>
  );
};
