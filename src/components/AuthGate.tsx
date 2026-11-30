import React, { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ArrowRight, Building2 } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { DEFAULT_EMPLOYEES } from '../data/employees';
import { PortraitAvatar } from './PortraitAvatar';

export const AuthGate: React.FC = () => {
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setSigningIn(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete sign-in.';
      setError(msg);
      setSigningIn(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#121620] text-[#ECEFF4]">
      <header className="flex items-center justify-between gap-8 border-b border-white/10 px-6 py-4 lg:px-10">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <Building2 className="h-5 w-5 text-[#E5A93C]" />
          <span className="font-display text-lg font-semibold tracking-tight text-white">
            AI Virtual Office
          </span>
        </div>
        <button
          type="button"
          onClick={handleSignIn}
          disabled={signingIn}
          className="rounded-lg bg-[#E5A93C] px-4 py-2 text-xs font-semibold text-[#121620] transition-colors hover:bg-[#F0B84D] disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {signingIn ? 'Opening Office...' : 'Sign In as Director'}
        </button>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 py-12 lg:grid-cols-12 lg:px-10">
        <div className="lg:col-span-6">
          <p className="mb-3 text-xs font-medium text-[#E5A93C]">
            Autonomous 2D Pixel Art Simulation · Persistent Workspace
          </p>
          <h1
            className="mb-5 text-4xl font-semibold tracking-tight text-white lg:text-5xl"
            style={{ textWrap: 'balance' }}
          >
            An office where AI doesn&apos;t just talk. AI actually works.
          </h1>
          <p className="mb-8 max-w-xl text-base leading-relaxed text-[#94A3B8]">
            Walk the floor as Director, assign projects to five specialized autonomous AI employees, watch them
            collaborate across desks and conference meetings, and inspect every report and memory saved in your
            company workspace.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleSignIn}
              disabled={signingIn}
              className="inline-flex items-center gap-2.5 rounded-lg bg-[#E5A93C] px-6 py-3 text-sm font-semibold text-[#121620] transition-colors hover:bg-[#F0B84D] disabled:opacity-60"
            >
              <span>{signingIn ? 'Signing in with Google...' : 'Enter Your Virtual Office'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <span className="text-xs text-[#7C8BA1]">
              Google Sign-In · All tasks, meetings &amp; memories persist automatically
            </span>
          </div>

          {error && (
            <p className="mt-4 text-sm text-[#F87171]" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-xl border border-white/10 bg-[#191F2E] p-6">
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-base font-semibold text-white">Your Autonomous Team</h2>
              <span className="font-mono text-xs text-[#94A3B8] tabular-nums">5 Specialists Ready</span>
            </div>
            <div className="divide-y divide-white/[0.07]">
              {DEFAULT_EMPLOYEES.map((emp) => (
                <div key={emp.id} className="flex items-center gap-4 py-3 first:pt-1 last:pb-1">
                  <PortraitAvatar agentId={emp.id} name={emp.name} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-semibold text-white">{emp.name}</span>
                      <span className="text-xs text-[#94A3B8]">· {emp.position}</span>
                    </div>
                    <p className="truncate text-xs text-[#7C8BA1]">{emp.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-white/10 px-6 py-4 text-xs text-[#7C8BA1] lg:px-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <span>WASD Move · E Interact · Click to Select · Scroll to Zoom</span>
          <span>6 Rooms · Real-Time Multi-Agent Orchestration</span>
        </div>
      </footer>
    </div>
  );
};
