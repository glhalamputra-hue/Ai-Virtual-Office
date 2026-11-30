import React, { useState } from 'react';
import type { ActivityLog, ChatMessage } from '../types/office';
import { PortraitAvatar } from './PortraitAvatar';

interface LogsViewProps {
  activities: ActivityLog[];
  messages: ChatMessage[];
  companyName: string;
  onUpdateCompanyName: (name: string) => Promise<void>;
}

function formatTs(ts: unknown): string {
  if (!ts) return 'Just now';
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }
  return 'Just now';
}

export const LogsView: React.FC<LogsViewProps> = ({
  activities,
  messages,
  companyName,
  onUpdateCompanyName,
}) => {
  const [tab, setTab] = useState<'activity' | 'collab' | 'settings'>('activity');
  const [nameInput, setNameInput] = useState(companyName);
  const [saving, setSaving] = useState(false);

  const collabMessages = messages.filter((m) => m.messageType === 'inter_agent');

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || saving) return;
    setSaving(true);
    try {
      await onUpdateCompanyName(nameInput.trim());
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto flex h-full w-full max-w-6xl flex-col gap-6 overflow-y-auto p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">Communication Logs &amp; Office Settings</h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Audit real-time office operations, inter-agent collaboration handoffs, and workspace settings.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[#191F2E] p-1">
          {(
            [
              { id: 'activity', label: `Activity Audit (${activities.length})` },
              { id: 'collab', label: `Inter-Agent Comms (${collabMessages.length})` },
              { id: 'settings', label: 'Office Settings' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === item.id ? 'bg-[#2A3348] text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'activity' && (
        <div className="divide-y divide-white/[0.07] rounded-xl border border-white/10 bg-[#191F2E]">
          {activities.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#94A3B8]">No activity logs recorded yet.</p>
          ) : (
            activities.map((act) => (
              <div key={act.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <PortraitAvatar agentId={act.actorId} name={act.actorName} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm text-[#E2E8F0]">
                      <span className="font-semibold text-white">{act.actorName}</span> · {act.message}
                    </p>
                    <p className="text-xs text-[#7C8BA1]">{act.actionType.replace('_', ' ')}</p>
                  </div>
                </div>
                <span className="font-mono text-xs text-[#64748B] tabular-nums shrink-0">
                  {formatTs(act.createdAt)}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'collab' && (
        <div className="divide-y divide-white/[0.07] rounded-xl border border-white/10 bg-[#191F2E]">
          {collabMessages.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#94A3B8]">
              No inter-agent collaboration handoffs yet. Launch a multi-agent project to watch agents coordinate.
            </p>
          ) : (
            collabMessages.map((msg) => (
              <div key={msg.id} className="flex items-start gap-3.5 px-5 py-4">
                <PortraitAvatar agentId={msg.senderId} name={msg.senderName} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-white">
                      {msg.senderName} → <span className="text-[#E5A93C] capitalize">{msg.recipientId}</span>
                    </span>
                    <span className="font-mono text-[#64748B] tabular-nums">{formatTs(msg.createdAt)}</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">{msg.content}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'settings' && (
        <form onSubmit={handleSaveName} className="max-w-lg space-y-4 rounded-xl border border-white/10 bg-[#191F2E] p-6">
          <div>
            <h2 className="text-base font-semibold text-white">Virtual Company Profile</h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              This company name is shared with every AI employee in their context and work reports.
            </p>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">Company Name</label>
            <input
              type="text"
              required
              maxLength={100}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#111520] px-3.5 py-2 text-sm text-white focus:border-[#E5A93C] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={saving || !nameInput.trim()}
            className="rounded-lg bg-[#E5A93C] px-4 py-2 text-xs font-semibold text-[#121620] hover:bg-[#F0B84D] disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Company Name'}
          </button>
        </form>
      )}
    </div>
  );
};
