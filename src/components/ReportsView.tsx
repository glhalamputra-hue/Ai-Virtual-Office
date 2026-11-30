import React, { useState } from 'react';
import { Download, FileText } from 'lucide-react';
import type { WorkReport } from '../types/office';
import { PortraitAvatar } from './PortraitAvatar';
import { SimpleMarkdown } from './SimpleMarkdown';

interface ReportsViewProps {
  reports: WorkReport[];
  initialReportId?: string | null;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ reports, initialReportId }) => {
  const [selectedId, setSelectedId] = useState<string | null>(initialReportId ?? null);
  const selected = reports.find((r) => r.id === selectedId) ?? reports[0] ?? null;

  const handleDownload = (report: WorkReport) => {
    const md = `# ${report.title}\n\nAuthor: ${report.authorName}\n\n## Summary\n${report.summary}\n\n---\n\n${report.content}`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${report.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto flex h-full w-full max-w-7xl flex-col gap-6 overflow-y-auto p-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-white">Work Reports &amp; Deliverables</h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Every document, research study, engineering spec, marketing playbook, and project synthesis filed by your
          AI team.
        </p>
      </div>

      <div className="grid min-h-[480px] flex-1 grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="divide-y divide-white/[0.07] overflow-y-auto rounded-xl border border-white/10 bg-[#191F2E] lg:col-span-4">
          {reports.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-10 text-center text-sm text-[#94A3B8]">
              <FileText className="mb-2 h-6 w-6 text-[#64748B]" />
              <p>No reports filed yet. Assign a task or launch a project to generate deliverables.</p>
            </div>
          ) : (
            reports.map((rep) => (
              <button
                key={rep.id}
                type="button"
                onClick={() => setSelectedId(rep.id)}
                className={`block w-full p-4 text-left transition-colors ${
                  selected?.id === rep.id ? 'bg-[#222B3F]' : 'hover:bg-white/[0.03]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <PortraitAvatar agentId={rep.authorAgentId} name={rep.authorName} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">{rep.title}</p>
                    <p className="truncate text-xs text-[#94A3B8]">Filed by {rep.authorName}</p>
                  </div>
                </div>
                <p className="mt-2 line-clamp-2 text-xs text-[#7C8BA1]">{rep.summary}</p>
              </button>
            ))
          )}
        </div>

        <div className="flex flex-col rounded-xl border border-white/10 bg-[#191F2E] p-6 lg:col-span-8">
          {!selected ? (
            <div className="flex flex-1 items-center justify-center text-sm text-[#94A3B8]">
              Select a report to read or download.
            </div>
          ) : (
            <div className="flex flex-1 flex-col overflow-y-auto">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <PortraitAvatar agentId={selected.authorAgentId} name={selected.authorName} size="md" />
                  <div>
                    <h2 className="font-display text-xl font-semibold text-white">{selected.title}</h2>
                    <p className="text-xs text-[#94A3B8]">Prepared by {selected.authorName}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownload(selected)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#121620] px-3.5 py-2 text-xs font-medium text-white hover:border-[#E5A93C]/50"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Markdown</span>
                </button>
              </div>

              <div className="mt-4 rounded-lg border border-white/[0.07] bg-[#141925] p-3.5 text-sm text-[#E2E8F0]">
                <span className="font-semibold text-[#E5A93C]">Executive Summary: </span>
                {selected.summary}
              </div>

              <div className="mt-5">
                <SimpleMarkdown content={selected.content} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
