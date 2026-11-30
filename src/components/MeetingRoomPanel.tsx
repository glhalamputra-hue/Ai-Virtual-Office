import React, { useEffect, useState } from 'react';
import { Users, Play, FastForward, CheckCircle2, Send } from 'lucide-react';
import { subscribeMeetingTurns } from '../lib/officeStore';
import type { Employee, Meeting, MeetingTurn } from '../types/office';
import { PortraitAvatar } from './PortraitAvatar';

interface MeetingRoomPanelProps {
  userId: string;
  employees: Employee[];
  meetings: Meeting[];
  meetingBusy: boolean;
  onStartMeeting: (title: string, agenda: string, participantIds: string[]) => Promise<string>;
  onNextTurn: (meeting: Meeting, turns: MeetingTurn[]) => Promise<void>;
  onDirectorSpeak: (meeting: Meeting, message: string) => Promise<void>;
  onConcludeMeeting: (meeting: Meeting, turns: MeetingTurn[]) => Promise<void>;
}

export const MeetingRoomPanel: React.FC<MeetingRoomPanelProps> = ({
  userId,
  employees,
  meetings,
  meetingBusy,
  onStartMeeting,
  onNextTurn,
  onDirectorSpeak,
  onConcludeMeeting,
}) => {
  const [title, setTitle] = useState('');
  const [agenda, setAgenda] = useState('');
  const [invitedIds, setInvitedIds] = useState<string[]>(['michael', 'sarah', 'david', 'emma']);
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(null);
  const [turns, setTurns] = useState<MeetingTurn[]>([]);
  const [directorNote, setDirectorNote] = useState('');

  const selectedMeeting = meetings.find((m) => m.id === selectedMeetingId) ?? meetings[0] ?? null;

  useEffect(() => {
    if (!selectedMeeting) {
      setTurns([]);
      return;
    }
    return subscribeMeetingTurns(userId, selectedMeeting.id, setTurns);
  }, [userId, selectedMeeting?.id]);

  const toggleInvite = (id: string) => {
    setInvitedIds((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id]
    );
  };

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !agenda.trim() || meetingBusy) return;
    const newId = await onStartMeeting(title.trim(), agenda.trim(), invitedIds);
    setSelectedMeetingId(newId);
    setTitle('');
    setAgenda('');
  };

  const handleDirectorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMeeting || !directorNote.trim() || meetingBusy) return;
    const text = directorNote.trim();
    setDirectorNote('');
    await onDirectorSpeak(selectedMeeting, text);
  };

  return (
    <div className="mx-auto flex h-full w-full max-w-7xl flex-col gap-6 overflow-y-auto p-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-white">Virtual Meeting Room</h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Convene invited AI employees at the conference table, run structured turn-based discussions, interject as
          Director, and save formal meeting minutes.
        </p>
      </div>

      {/* Convene New Meeting Form */}
      <form onSubmit={handleStart} className="rounded-xl border border-white/10 bg-[#191F2E] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">Convene New Meeting</h2>
          <button
            type="button"
            onClick={() => {
              setTitle('Website & Product Launch Sync');
              setAgenda(
                'Align on market insights, target audience messaging, technical build timeline, and immediate action items.'
              );
              setInvitedIds(['michael', 'alex', 'sarah', 'david', 'emma']);
            }}
            className="text-xs font-medium text-[#E5A93C] hover:underline"
          >
            Fill sample agenda
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          <input
            type="text"
            required
            maxLength={180}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Meeting title"
            className="rounded-lg border border-white/10 bg-[#111520] px-3.5 py-2 text-sm text-white placeholder-[#64748B] focus:border-[#E5A93C] focus:outline-none lg:col-span-4"
          />
          <input
            type="text"
            required
            maxLength={2000}
            value={agenda}
            onChange={(e) => setAgenda(e.target.value)}
            placeholder="Agenda & discussion questions..."
            className="rounded-lg border border-white/10 bg-[#111520] px-3.5 py-2 text-sm text-white placeholder-[#64748B] focus:border-[#E5A93C] focus:outline-none lg:col-span-6"
          />
          <button
            type="submit"
            disabled={meetingBusy || !title.trim() || !agenda.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#E5A93C] px-4 py-2 text-xs font-semibold text-[#121620] hover:bg-[#F0B84D] disabled:opacity-50 lg:col-span-2 whitespace-nowrap"
          >
            <Users className="h-4 w-4" />
            <span>Start Meeting</span>
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#94A3B8]">Invite:</span>
          {employees.map((emp) => {
            const checked = invitedIds.includes(emp.id);
            return (
              <button
                key={emp.id}
                type="button"
                onClick={() => toggleInvite(emp.id)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  checked
                    ? 'border-[#E5A93C]/60 bg-[#E5A93C]/15 text-[#FFF2D4]'
                    : 'border-white/10 bg-[#121620] text-[#94A3B8] hover:text-white'
                }`}
              >
                {emp.name} ({emp.position})
              </button>
            );
          })}
        </div>
      </form>

      {/* Meetings Split */}
      <div className="grid min-h-[420px] flex-1 grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="divide-y divide-white/[0.07] overflow-y-auto rounded-xl border border-white/10 bg-[#191F2E] lg:col-span-4">
          {meetings.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#94A3B8]">
              No meetings recorded yet. Convene your first roundtable above.
            </div>
          ) : (
            meetings.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMeetingId(m.id)}
                className={`block w-full p-4 text-left transition-colors ${
                  selectedMeeting?.id === m.id ? 'bg-[#222B3F]' : 'hover:bg-white/[0.03]'
                }`}
              >
                <div className="text-sm font-semibold text-white">{m.title}</div>
                <div className="mt-1 text-xs text-[#94A3B8]">
                  <span className={m.status === 'In Progress' ? 'text-[#C4B5FD]' : 'text-[#4ADE80]'}>
                    {m.status}
                  </span>{' '}
                  · {m.participantIds.length} participants
                </div>
              </button>
            ))
          )}
        </div>

        {/* Live Transcript & Controls */}
        <div className="flex flex-col rounded-xl border border-white/10 bg-[#191F2E] p-5 lg:col-span-8">
          {!selectedMeeting ? (
            <div className="flex flex-1 items-center justify-center text-sm text-[#94A3B8]">
              Select a meeting to view live discussion turns and decisions.
            </div>
          ) : (
            <div className="flex flex-1 flex-col overflow-hidden">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">{selectedMeeting.title}</h2>
                  <p className="mt-1 text-xs text-[#94A3B8]">Agenda: {selectedMeeting.agenda}</p>
                </div>

                {selectedMeeting.status === 'In Progress' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={meetingBusy}
                      onClick={() => void onNextTurn(selectedMeeting, turns)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#252E42] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#313D56] disabled:opacity-50"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>{meetingBusy ? 'Speaking...' : 'Next Speaker Turn'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={meetingBusy}
                      onClick={() => void onConcludeMeeting(selectedMeeting, turns)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#E5A93C] px-3 py-1.5 text-xs font-semibold text-[#121620] hover:bg-[#F0B84D] disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Conclude &amp; Summarize</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Transcript */}
              <div className="flex-1 space-y-4 overflow-y-auto py-4">
                {turns.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#94A3B8]">
                    Participants are walking into the Meeting Room. Click{' '}
                    <strong className="text-white">Next Speaker Turn</strong> to begin.
                  </div>
                ) : (
                  turns.map((turn) => (
                    <div key={turn.id} className="flex items-start gap-3">
                      <PortraitAvatar agentId={turn.speakerId} name={turn.speakerName} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-semibold text-white">{turn.speakerName}</span>
                          <span className="text-[#7C8BA1]">
                            · {turn.speakerRole} · {turn.turnType}
                          </span>
                        </div>
                        <p className="mt-1 text-sm leading-relaxed text-[#CBD5E1]">{turn.content}</p>
                      </div>
                    </div>
                  ))
                )}

                {selectedMeeting.status === 'Completed' && selectedMeeting.summary && (
                  <div className="mt-4 rounded-lg border border-[#4ADE80]/25 bg-[#121620] p-4">
                    <h3 className="text-xs font-semibold text-[#4ADE80]">Meeting Minutes &amp; Summary</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#E2E8F0]">{selectedMeeting.summary}</p>
                    {selectedMeeting.decisions.length > 0 && (
                      <div className="mt-3 border-t border-white/10 pt-3">
                        <h4 className="text-xs font-semibold text-[#CBD5E1]">Key Decisions</h4>
                        <ul className="mt-1.5 space-y-1 text-xs text-[#CBD5E1]">
                          {selectedMeeting.decisions.map((d, i) => (
                            <li key={i} className="flex gap-2">
                              <span className="font-mono text-[#E5A93C] tabular-nums">{i + 1}.</span>
                              <span>{d}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Director Interjection Box */}
              {selectedMeeting.status === 'In Progress' && (
                <form onSubmit={handleDirectorSubmit} className="flex gap-2 border-t border-white/10 pt-3">
                  <input
                    type="text"
                    value={directorNote}
                    onChange={(e) => setDirectorNote(e.target.value)}
                    placeholder="Speak as Director to steer the discussion..."
                    disabled={meetingBusy}
                    className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#111520] px-3 py-2 text-sm text-white placeholder-[#64748B] focus:border-[#E5A93C] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!directorNote.trim() || meetingBusy}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#252E42] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#313D56] disabled:opacity-40"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Speak</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
