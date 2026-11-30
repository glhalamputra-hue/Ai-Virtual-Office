import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { Employee, TaskPriority } from '../types/office';

interface NewTaskModalProps {
  employees: Employee[];
  initialAgentId?: string;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    description: string;
    assignedAgentId: string;
    priority: TaskPriority;
    deadline: string;
    runNow: boolean;
  }) => Promise<void>;
}

export const NewTaskModal: React.FC<NewTaskModalProps> = ({
  employees,
  initialAgentId,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedAgentId, setAssignedAgentId] = useState(initialAgentId || employees[0]?.id || 'sarah');
  const [priority, setPriority] = useState<TaskPriority>('High');
  const [deadline, setDeadline] = useState('');
  const [runNow, setRunNow] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        assignedAgentId,
        priority,
        deadline: deadline.trim(),
        runNow,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-xl border border-white/10 bg-[#191F2E] p-6">
        <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="font-display text-lg font-semibold text-white">Assign Autonomous Task</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-white/10 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">Assign To</label>
            <select
              value={assignedAgentId}
              onChange={(e) => setAssignedAgentId(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#111520] px-3 py-2 text-sm text-white focus:border-[#E5A93C] focus:outline-none"
            >
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} — {emp.position} ({emp.state})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">Task Title</label>
            <input
              type="text"
              required
              maxLength={180}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Competitive teardown of virtual workspace platforms"
              className="w-full rounded-lg border border-white/10 bg-[#111520] px-3 py-2 text-sm text-white placeholder-[#64748B] focus:border-[#E5A93C] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">Detailed Requirements</label>
            <textarea
              required
              rows={4}
              maxLength={2500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Specify deliverables, audience, format, and goals..."
              className="w-full rounded-lg border border-white/10 bg-[#111520] px-3 py-2 text-sm text-white placeholder-[#64748B] focus:border-[#E5A93C] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full rounded-lg border border-white/10 bg-[#111520] px-3 py-2 text-sm text-white focus:border-[#E5A93C] focus:outline-none"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">Deadline</label>
              <input
                type="text"
                maxLength={64}
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                placeholder="End of day"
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
            <span>Have the employee walk to their desk and execute autonomously right away</span>
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !title.trim() || !description.trim()}
              className="rounded-lg bg-[#E5A93C] px-4 py-2 text-xs font-semibold text-[#121620] hover:bg-[#F0B84D] disabled:opacity-50"
            >
              {submitting ? 'Creating Task...' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
