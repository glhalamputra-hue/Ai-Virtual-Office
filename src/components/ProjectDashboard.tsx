import React, { useState } from 'react';
import { Rocket, Play, Layers } from 'lucide-react';
import type { Employee, Project, Task } from '../types/office';
import { PortraitAvatar } from './PortraitAvatar';
import { SimpleMarkdown } from './SimpleMarkdown';

interface ProjectDashboardProps {
  employees: Employee[];
  projects: Project[];
  tasks: Task[];
  orchestrating: boolean;
  onLaunchProject: (title: string, brief: string) => Promise<void>;
  onRunTask: (task: Task) => Promise<void>;
}

const STARTER_BRIEFS = [
  {
    title: 'Business Analysis for AI Virtual Office',
    brief:
      'Buatkan analisis bisnis komprehensif untuk produk AI Virtual Office: riset pasar & kompetitor, analisis target pengguna & strategi marketing, serta evaluasi kebutuhan arsitektur teknis dan roadmap implementasi.',
  },
  {
    title: 'Product Website Launch Strategy',
    brief:
      'Plan the launch of our new company website: research top SaaS landing page benchmarks, craft conversion-focused copy & GTM campaign, and outline the frontend/backend technical specification.',
  },
];

export const ProjectDashboard: React.FC<ProjectDashboardProps> = ({
  employees,
  projects,
  tasks,
  orchestrating,
  onLaunchProject,
  onRunTask,
}) => {
  const [title, setTitle] = useState('');
  const [brief, setBrief] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  const selectedProject = projects.find((p) => p.id === selectedProjectId) ?? projects[0] ?? null;
  const projectTasks = selectedProject ? tasks.filter((t) => t.projectId === selectedProject.id) : [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !brief.trim() || orchestrating) return;
    const t = title.trim();
    const b = brief.trim();
    setTitle('');
    setBrief('');
    await onLaunchProject(t, b);
  };

  return (
    <div className="mx-auto flex h-full w-full max-w-7xl flex-col gap-6 overflow-y-auto p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">Multi-Agent Projects</h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Give Michael a high-level objective. He plans workstreams, delegates to Sarah, Emma, David, and Alex,
            tracks collaboration, and compiles the final executive report.
          </p>
        </div>
      </div>

      {/* New Project Kickoff Panel */}
      <div className="rounded-xl border border-white/10 bg-[#191F2E] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <PortraitAvatar agentId="michael" name="Michael" size="md" />
            <div>
              <h2 className="text-sm font-semibold text-white">Launch Coordinated Company Project</h2>
              <p className="text-xs text-[#94A3B8]">Lead Coordinator: Michael · Project Manager</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {STARTER_BRIEFS.map((preset) => (
              <button
                key={preset.title}
                type="button"
                onClick={() => {
                  setTitle(preset.title);
                  setBrief(preset.brief);
                }}
                className="rounded-lg border border-white/10 bg-[#121620] px-3 py-1.5 text-xs text-[#CBD5E1] transition-colors hover:border-[#E5A93C]/50 hover:text-white"
              >
                Use template: {preset.title}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          <input
            type="text"
            required
            maxLength={160}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Project title (e.g., Business Analysis for AI Virtual Office)"
            className="rounded-lg border border-white/10 bg-[#111520] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#E5A93C] focus:outline-none lg:col-span-4"
          />
          <input
            type="text"
            required
            maxLength={2000}
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            placeholder="Describe the goal and what departments should deliver..."
            className="rounded-lg border border-white/10 bg-[#111520] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#E5A93C] focus:outline-none lg:col-span-6"
          />
          <button
            type="submit"
            disabled={orchestrating || !title.trim() || !brief.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#E5A93C] px-4 py-2.5 text-xs font-semibold text-[#121620] transition-colors hover:bg-[#F0B84D] disabled:opacity-50 lg:col-span-2 whitespace-nowrap"
          >
            <Rocket className="h-4 w-4" />
            <span>{orchestrating ? 'Running Team...' : 'Launch Project'}</span>
          </button>
        </form>
      </div>

      {/* Projects Split */}
      <div className="grid min-h-[420px] flex-1 grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="divide-y divide-white/[0.07] overflow-y-auto rounded-xl border border-white/10 bg-[#191F2E] lg:col-span-4">
          {projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-10 text-center text-sm text-[#94A3B8]">
              <Layers className="mb-2 h-6 w-6 text-[#64748B]" />
              <p>No multi-agent projects launched yet. Try a starter template above.</p>
            </div>
          ) : (
            projects.map((proj) => {
              const active = selectedProject?.id === proj.id;
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => setSelectedProjectId(proj.id)}
                  className={`block w-full p-4 text-left transition-colors ${
                    active ? 'bg-[#222B3F]' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold text-white">{proj.title}</span>
                    <span className="font-mono text-xs text-[#E5A93C] tabular-nums">{proj.progress}%</span>
                  </div>
                  <p className="mt-1 text-xs text-[#94A3B8]">{proj.status}</p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#111520]">
                    <div
                      className="h-full rounded-full bg-[#4ADE80] transition-all"
                      style={{ width: `${Math.max(4, proj.progress)}%` }}
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="flex flex-col rounded-xl border border-white/10 bg-[#191F2E] p-5 lg:col-span-8">
          {!selectedProject ? (
            <div className="flex flex-1 items-center justify-center text-sm text-[#94A3B8]">
              Select a project to inspect delegated specialist workstreams and Michael&apos;s executive report.
            </div>
          ) : (
            <div className="space-y-6 overflow-y-auto">
              <div className="border-b border-white/10 pb-4">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="font-display text-xl font-semibold text-white">{selectedProject.title}</h2>
                  <span className="font-mono text-xs text-[#4ADE80] tabular-nums">
                    {selectedProject.status} · {selectedProject.progress}%
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">{selectedProject.brief}</p>
              </div>

              {/* Specialist Subtasks */}
              <div>
                <h3 className="mb-3 text-xs font-semibold text-[#94A3B8]">
                  Coordinated Specialist Workstreams ({projectTasks.length})
                </h3>
                <div className="divide-y divide-white/[0.07] rounded-lg border border-white/10 bg-[#121620]">
                  {projectTasks.map((task) => {
                    const emp = employees.find((e) => e.id === task.assignedAgentId);
                    return (
                      <div key={task.id} className="flex items-center justify-between gap-3 p-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <PortraitAvatar
                            agentId={task.assignedAgentId}
                            name={emp?.name ?? task.assignedAgentId}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-white">{task.title}</p>
                            <p className="text-xs text-[#94A3B8]">
                              {emp?.name ?? task.assignedAgentId} ({emp?.position ?? 'Specialist'}) · {task.status} ·{' '}
                              <span className="font-mono tabular-nums">{task.progress}%</span>
                            </p>
                          </div>
                        </div>
                        {(task.status === 'Assigned' || task.status === 'Failed') && (
                          <button
                            type="button"
                            onClick={() => void onRunTask(task)}
                            className="inline-flex items-center gap-1 rounded-md bg-[#E5A93C] px-2.5 py-1.5 text-xs font-semibold text-[#121620] hover:bg-[#F0B84D] shrink-0"
                          >
                            <Play className="h-3 w-3" />
                            <span>Run</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Final Synthesized Executive Report */}
              {selectedProject.finalSummary && (
                <div>
                  <h3 className="mb-2 text-xs font-semibold text-[#E5A93C]">
                    Michael&apos;s Unified Executive Project Report
                  </h3>
                  <div className="rounded-lg border border-white/10 bg-[#121620] p-5">
                    <SimpleMarkdown content={selectedProject.finalSummary} />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
