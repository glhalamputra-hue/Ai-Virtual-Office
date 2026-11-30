import React, { useEffect, useState } from 'react';
import { Plus, Volume2, VolumeX, LogOut } from 'lucide-react';
import type { NavTab } from '../types/office';

interface OfficeHeaderProps {
  companyName: string;
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenNewTask: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onSignOut: () => void;
  activeTaskCount: number;
  activeMeetingCount: number;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: 'office', label: 'Office Floor' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'projects', label: 'Projects' },
  { id: 'meetings', label: 'Meetings' },
  { id: 'reports', label: 'Reports' },
  { id: 'logs', label: 'Logs' },
];

export const OfficeHeader: React.FC<OfficeHeaderProps> = ({
  companyName,
  activeTab,
  onSelectTab,
  onOpenNewTask,
  muted,
  onToggleMute,
  onSignOut,
  activeTaskCount,
  activeMeetingCount,
}) => {
  const [clock, setClock] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const timeStr = clock.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateStr = clock.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-6 border-b border-white/10 bg-[#151A26] px-4 lg:px-6">
      {/* Zone 1: Brand Title (single line) */}
      <button
        type="button"
        onClick={() => onSelectTab('office')}
        className="font-display text-base font-semibold tracking-tight text-white transition-colors hover:text-[#E5A93C] whitespace-nowrap shrink-0"
      >
        {companyName || 'AI Virtual Office'}
      </button>

      {/* Zone 2: Clean Single-Line Navigation Links */}
      <nav className="flex items-center gap-1 overflow-x-auto sm:gap-5" aria-label="Primary">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          const count =
            item.id === 'tasks' && activeTaskCount > 0
              ? activeTaskCount
              : item.id === 'meetings' && activeMeetingCount > 0
                ? activeMeetingCount
                : 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative px-2 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                isActive ? 'text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              <span>{item.label}</span>
              {count > 0 && (
                <span className="ml-1.5 font-mono text-xs text-[#E5A93C] tabular-nums">{count}</span>
              )}
              {isActive && (
                <span className="absolute right-2 bottom-0 left-2 h-0.5 rounded-full bg-[#E5A93C]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Clock + Primary Action */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="hidden items-center gap-2 font-mono text-xs text-[#94A3B8] tabular-nums xl:flex whitespace-nowrap">
          <span>{dateStr}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#ECEFF4]">{timeStr}</span>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] transition-colors hover:bg-white/10 hover:text-white"
          title={muted ? 'Unmute sound effects' : 'Mute sound effects'}
          aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onOpenNewTask}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#E5A93C] px-3.5 py-2 text-xs font-semibold text-[#121620] transition-colors hover:bg-[#F0B84D] whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Assign Task</span>
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] transition-colors hover:bg-white/10 hover:text-white"
          title="Sign out"
          aria-label="Sign out"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};
