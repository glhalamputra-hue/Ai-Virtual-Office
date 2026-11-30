import React, { useMemo, useState } from 'react';
import { Play, RotateCcw, Ban, Search, Plus, FileText, Trash2 } from 'lucide-react';
import type { Employee, Task, TaskStatus } from '../types/office';
import { PortraitAvatar } from './PortraitAvatar';
import { SimpleMarkdown } from './SimpleMarkdown';

interface TaskDashboardProps {
  employees: Employee[];
  tasks: Task[];
  onOpenNewTask: () => void;
  onRunTask: (task: Task) => Promise<void>;
  onCancelTask: (taskId: string) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onSelectEmployee: (agentId: string) => void;
}

const FILTER_OPTIONS: Array<{ id: 'all' | 'active' | 'completed' | 'failed'; label: string }> = [
  { id: 'all', label: 'All Tasks' },
  { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' },
  { id: 'failed', label: 'Failed' },
];

function getStatusTextClass(status: TaskStatus): string {
  switch (status) {
    case 'Completed':
      return 'text-[#4ADE80]';
    case 'In Progress':
    case 'Review':
      return 'text-[#38BDF8]';
    case 'Failed':
      return 'text-[#F87171]';
    case 'Cancelled':
      return 'text-[#64748B]';
    default:
      return 'text-[#FBBF24]';
  }
}

export const TaskDashboard: React.FC<TaskDashboardProps> = ({
  employees,
  tasks,
  onOpenNewTask,
  onRunTask,
  onCancelTask,
  onDeleteTask,
  onSelectEmployee,
}) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'completed' | 'failed'>('all');
  const [search, setSearch] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const empMap = useMemo(() => {
    const map = new Map<string, Employee>();
    employees.forEach((e) => map.set(e.id, e));
    return map;
  }, [employees]);

  const counts = useMemo(() => {
    const active = tasks.filter((t) =>
      ['Pending', 'Assigned', 'In Progress', 'Waiting', 'Review'].includes(t.status)
    ).length;
    const completed = tasks.filter((t) => t.status === 'Completed').length;
    const failed = tasks.filter((t) => t.status === 'Failed').length;
    return { total: tasks.length, active, completed, failed };
  }, [tasks]);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (filter === 'active' && !['Pending', 'Assigned', 'In Progress', 'Waiting', 'Review'].includes(t.status)) {
        return false;
      }
      if (filter === 'completed' && t.status !== 'Completed') return false;
      if (filter === 'failed' && t.status !== 'Failed') return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const empName = empMap.get(t.assignedAgentId)?.name.toLowerCase() ?? '';
        return (
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          empName.includes(q)
        );
      }
      return true;
    });
  }, [tasks, filter, search, empMap]);

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) ?? filtered[0] ?? null;

  return (
    <div className="mx-auto flex h-full w-full max-w-7xl flex-col gap-6 overflow-y-auto p-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">Task Management</h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Track autonomous execution plans, monitor employee workload, and inspect real deliverables.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNewTask}
          className="inline-flex items-center gap-2 rounded-lg bg-[#E5A93C] px-4 py-2 text-xs font-semibold text-[#121620] hover:bg-[#F0B84D]"
        >
          <Plus className="h-4 w-4" />
          <span>New Task</span>
        </button>
      </div>

      {/* KPI Strip (Single Elevation, Tabular Numerals) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total Tasks', value: counts.total, tone: 'text-white' },
          { label: 'Active Queue', value: counts.active, tone: 'text-[#38BDF8]' },
          { label: 'Completed', value: counts.completed, tone: 'text-[#4ADE80]' },
          { label: 'Failed / Retry', value: counts.failed, tone: 'text-[#F87171]' },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-white/10 bg-[#191F2E] px-5 py-4">
            <p className="text-xs font-medium text-[#94A3B8]">{kpi.label}</p>
            <p className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${kpi.tone}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Employee Workload Bar */}
      <div className="rounded-xl border border-white/10 bg-[#191F2E] p-4">
        <h2 className="mb-3 text-xs font-semibold text-[#CBD5E1]">Employee Workload</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {employees.map((emp) => {
            const activeCount = tasks.filter(
              (t) =>
                t.assignedAgentId === emp.id &&
                ['Pending', 'Assigned', 'In Progress', 'Waiting', 'Review'].includes(t.status)
            ).length;
            const doneCount = tasks.filter((t) => t.assignedAgentId === emp.id && t.status === 'Completed').length;
            return (
              <button
                key={emp.id}
                type="button"
                onClick={() => onSelectEmployee(emp.id)}
                className="flex items-center gap-3 rounded-lg border border-white/[0.08] bg-[#141925] p-2.5 text-left transition-colors hover:border-white/20"
              >
                <PortraitAvatar agentId={emp.id} name={emp.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-white">{emp.name}</div>
                  <div className="mt-0.5 text-[11px] text-[#94A3B8] tabular-nums">
                    {activeCount} active · {doneCount} done
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg bg-[#191F2E] p-1">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === opt.id ? 'bg-[#2A3348] text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks or assignee..."
            className="w-full rounded-lg border border-white/10 bg-[#191F2E] py-2 pr-3 pl-9 text-xs text-white placeholder-[#64748B] focus:border-[#E5A93C] focus:outline-none"
          />
        </div>
      </div>

      {/* Main Split: Task List + Deliverable Inspector */}
      <div className="grid min-h-[420px] flex-1 grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="divide-y divide-white/[0.07] overflow-y-auto rounded-xl border border-white/10 bg-[#191F2E] lg:col-span-5">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-10 text-center">
              <p className="text-sm text-[#94A3B8]">No tasks match the current filter.</p>
              <button
                type="button"
                onClick={onOpenNewTask}
                className="mt-4 rounded-lg bg-[#E5A93C] px-4 py-2 text-xs font-semibold text-[#121620] hover:bg-[#F0B84D]"
              >
                Assign Your First Task
              </button>
            </div>
          ) : (
            filtered.map((task) => {
              const assignee = empMap.get(task.assignedAgentId);
              const isSelected = selectedTask?.id === task.id;
              return (
                <div
                  key={task.id}
                  onClick={() => setSelectedTaskId(task.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && setSelectedTaskId(task.id)}
                  className={`cursor-pointer p-4 transition-colors ${
                    isSelected ? 'bg-[#222B3F]' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">{task.title}</h3>
                    <span className={`font-mono text-xs font-medium tabular-nums shrink-0 ${getStatusTextClass(task.status)}`}>
                      {task.progress}%
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#94A3B8]">
                    <span>{assignee?.name ?? task.assignedAgentId}</span>
                    <span aria-hidden="true">·</span>
                    <span className={getStatusTextClass(task.status)}>{task.status}</span>
                    <span aria-hidden="true">·</span>
                    <span>{task.priority}</span>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#111520]">
                    <div
                      className="h-full rounded-full bg-[#E5A93C] transition-all"
                      style={{ width: `${Math.max(4, task.progress)}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Deliverable Detail Pane */}
        <div className="flex flex-col rounded-xl border border-white/10 bg-[#191F2E] p-5 lg:col-span-7">
          {!selectedTask ? (
            <div className="flex flex-1 flex-col items-center justify-center text-center text-sm text-[#94A3B8]">
              <FileText className="mb-2 h-6 w-6 text-[#64748B]" />
              <span>Select a task to inspect its autonomous plan and deliverable output.</span>
            </div>
          ) : (
            <div className="flex flex-1 flex-col overflow-y-auto">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">{selectedTask.title}</h2>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                    <span>Assigned to {empMap.get(selectedTask.assignedAgentId)?.name ?? selectedTask.assignedAgentId}</span>
                    <span aria-hidden="true">·</span>
                    <span className={getStatusTextClass(selectedTask.status)}>{selectedTask.status}</span>
                    <span aria-hidden="true">·</span>
                    <span>Priority {selectedTask.priority}</span>
                    {selectedTask.deadline && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Due {selectedTask.deadline}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {(selectedTask.status === 'Assigned' ||
                    selectedTask.status === 'Pending' ||
                    selectedTask.status === 'Failed') && (
                    <button
                      type="button"
                      onClick={() => void onRunTask(selectedTask)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#E5A93C] px-3 py-1.5 text-xs font-semibold text-[#121620] hover:bg-[#F0B84D]"
                    >
                      {selectedTask.status === 'Failed' ? (
                        <RotateCcw className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5" />
                      )}
                      <span>{selectedTask.status === 'Failed' ? 'Retry Task' : 'Execute Task'}</span>
                    </button>
                  )}
                  {['Pending', 'Assigned', 'Waiting'].includes(selectedTask.status) && (
                    <button
                      type="button"
                      onClick={() => void onCancelTask(selectedTask.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:bg-white/5"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      <span>Cancel</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void onDeleteTask(selectedTask.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-[#94A3B8] hover:border-[#F87171]/40 hover:text-[#F87171]"
                    title="Delete task"
                    aria-label="Delete task"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-4 space-y-5">
                <div>
                  <h3 className="text-xs font-semibold text-[#94A3B8]">Task Brief</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#E2E8F0]">{selectedTask.description}</p>
                </div>

                {selectedTask.planSteps.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-[#94A3B8]">Autonomous Execution Plan</h3>
                    <ol className="mt-2 space-y-1.5 text-sm text-[#CBD5E1]">
                      {selectedTask.planSteps.map((step, i) => (
                        <li key={i} className="flex gap-2.5">
                          <span className="font-mono text-xs text-[#E5A93C] tabular-nums">{i + 1}.</span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {selectedTask.errorInfo && (
                  <div className="rounded-lg border border-[#F87171]/30 bg-[#2C161D] p-3 text-xs text-[#FCA5A5]">
                    Execution error: {selectedTask.errorInfo}
                  </div>
                )}

                {selectedTask.output ? (
                  <div>
                    <h3 className="mb-2 text-xs font-semibold text-[#94A3B8]">Produced Deliverable</h3>
                    <div className="rounded-lg border border-white/10 bg-[#121620] p-4">
                      <SimpleMarkdown content={selectedTask.output} />
                    </div>
                    {selectedTask.evaluation && (
                      <p className="mt-3 text-xs text-[#94A3B8]">
                        <span className="font-semibold text-[#CBD5E1]">Quality Self-Check: </span>
                        {selectedTask.evaluation}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[#7C8BA1]">
                    No output generated yet. Click Execute Task to have the assigned AI employee plan and produce
                    the deliverable.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
