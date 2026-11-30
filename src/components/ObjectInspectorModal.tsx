import React from 'react';
import { X, Coffee, Users, ClipboardList, BookOpen, FolderKanban, Sparkles } from 'lucide-react';
import type { InteractiveObjectInfo, NavTab } from '../types/office';

interface ObjectInspectorModalProps {
  object: InteractiveObjectInfo;
  onClose: () => void;
  onNavigate: (tab: NavTab) => void;
  onBrewCoffee: () => void;
  onSelectEmployee: (agentId: string) => void;
}

export const ObjectInspectorModal: React.FC<ObjectInspectorModalProps> = ({
  object,
  onClose,
  onNavigate,
  onBrewCoffee,
  onSelectEmployee,
}) => {
  const handlePrimaryAction = () => {
    if (object.ownerAgentId && (object.type === 'desk' || object.type === 'reception_desk' || object.type === 'chair')) {
      onSelectEmployee(object.ownerAgentId);
      onClose();
      return;
    }
    switch (object.type) {
      case 'meeting_table':
        onNavigate('meetings');
        break;
      case 'whiteboard':
        onNavigate(object.id.includes('workspace') ? 'tasks' : 'projects');
        break;
      case 'bookshelf':
        onNavigate('reports');
        break;
      case 'computer':
        onNavigate(object.id.includes('ceo') ? 'projects' : 'tasks');
        break;
      case 'coffee_machine':
      case 'water_dispenser':
        onBrewCoffee();
        break;
      default:
        break;
    }
    onClose();
  };

  const renderIcon = () => {
    switch (object.type) {
      case 'coffee_machine':
      case 'water_dispenser':
        return <Coffee className="h-5 w-5 text-[#E5A93C]" />;
      case 'meeting_table':
        return <Users className="h-5 w-5 text-[#A78BFA]" />;
      case 'bookshelf':
        return <BookOpen className="h-5 w-5 text-[#38BDF8]" />;
      case 'whiteboard':
        return <FolderKanban className="h-5 w-5 text-[#4ADE80]" />;
      case 'computer':
      case 'desk':
        return <ClipboardList className="h-5 w-5 text-[#E5A93C]" />;
      default:
        return <Sparkles className="h-5 w-5 text-[#94A3B8]" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#191F2E] p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#121620]">
              {renderIcon()}
            </div>
            <div>
              <h3 className="font-display text-base font-semibold text-white">{object.name}</h3>
              <p className="text-xs text-[#94A3B8]">
                {object.room} · {object.type.replace('_', ' ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#CBD5E1]">{object.description}</p>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 px-3.5 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-white/5"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="rounded-lg bg-[#E5A93C] px-4 py-2 text-xs font-semibold text-[#121620] hover:bg-[#F0B84D]"
          >
            {object.actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
