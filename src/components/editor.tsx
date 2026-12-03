'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, LoaderCircle, Play, Send, Terminal, XCircle } from 'lucide-react';
import type { Challenge } from '@/lib/challenges';
import { createClient, hasSupabase } from '@/lib/supabase';

const Monaco = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => <div className="h-full min-h-[380px] animate-pulse bg-[#0d1016]" />,
});

type TestCase = { name: string; args: unknown[]; expected: unknown };
type Result = {
  status: string;
  passed: number;
  total: number;
  runtime_ms?: number;
  results?: { name: string; passed: boolean }[];
  error?: string;
  mode?: string;
};

export function ChallengeEditor({ challenge }: { challenge: Challenge }) {
  const [code, setCode] = useState(challenge.starter);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<'Test cases' | 'Test results'>('Test cases');
  const [cases, setCases] = useState<TestCase[]>([]);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_RUNNER_URL || 'http://localhost:8000'}/api/challenges/${challenge.id}`)
      .then((response) => response.json())
      .then((data) => setCases(data.public_tests || []))
      .catch(() => setCases([]));
  }, [challenge.id]);

  async function run(submit: boolean) {
    setBusy(true);
    setResult(null);
    setTab('Test results');
    try {
      let token: string | undefined;
      if (submit) {
        if (!hasSupabase) throw new Error('Supabase authentication is not configured. Add your Supabase URL and anon key, then create an account to submit.');
        const { data } = await createClient().auth.getSession();
        token = data.session?.access_token;
        if (!token) throw new Error('Sign in before submitting. You can run public tests without an account.');
      }
      const headers: Record<string, string> = { 'content-type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const base = process.env.NEXT_PUBLIC_RUNNER_URL || 'http://localhost:8000';
      const response = await fetch(`${base}/api/run`, {
        method: 'POST', headers, body: JSON.stringify({ challenge_id: challenge.id, code, submit }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Execution request failed');
      setResult(data);
    } catch (error) {
      setResult({ status: 'error', passed: 0, total: 0, error: error instanceof Error ? error.message : 'Could not connect to the Python runner.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full min-h-[480px] flex-col bg-[#0d1016]">
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-line px-3">
        <div className="flex items-center gap-2 text-[10px] mono"><span className="text-[#7f8794]">PY</span><span className="text-[#c1c6cf]">solution.py</span></div>
        <div className="flex gap-2">
          <button disabled={busy} onClick={() => run(false)} className="rounded-md border border-line px-3 py-1.5 text-[10px] hover:bg-white/[.04] disabled:opacity-50">
            {busy ? <LoaderCircle className="mr-1 inline animate-spin" size={12} /> : <Play className="mr-1 inline" size={11} />}Run Code
          </button>
          <button disabled={busy} onClick={() => run(true)} className="rounded-md bg-lime px-3 py-1.5 text-[10px] font-bold text-ink hover:bg-[#f4f4f5] disabled:opacity-50">
            {busy ? <LoaderCircle className="mr-1 inline animate-spin" size={12} /> : <Send className="mr-1 inline" size={11} />}Submit
          </button>
        </div>
      </div>
      <div className="min-h-[320px] flex-1">
        <Monaco height="100%" language="python" theme="vs-dark" value={code} onChange={(value) => setCode(value || '')} options={{
          fontSize: 12, fontFamily: 'DM Mono, monospace', minimap: { enabled: false }, scrollBeyondLastLine: false,
          padding: { top: 16 }, lineNumbers: 'on', renderLineHighlight: 'gutter', automaticLayout: true, tabSize: 4,
          wordWrap: 'on', bracketPairColorization: { enabled: true },
        }} />
      </div>
      <div className="flex h-[174px] shrink-0 flex-col border-t border-line">
        <div className="flex h-9 shrink-0 items-center gap-5 border-b border-line px-4 text-[10px]">
          {(['Test cases', 'Test results'] as const).map((name) => <button key={name} onClick={() => setTab(name)} className={tab === name ? 'text-white' : 'text-muted'}>{name}{name === 'Test cases' && <span className="ml-1 text-[#6d7581]">{cases.length}</span>}</button>)}
          <span className="ml-auto text-[9px] mono text-[#68717d]"><Terminal className="mr-1 inline" size={11} />Console</span>
        </div>
        <div className="overflow-auto p-3 text-[10px]">
          {tab === 'Test cases' ? cases.length ? <div className="grid grid-cols-2 gap-2">{cases.map((test, index) => <div key={test.name} className="rounded-md border border-line bg-white/[.02] p-2"><div className="mb-1 text-[#9ca3af]">Example {index + 1}</div><div className="mono text-[#747d89]">Input: {JSON.stringify(test.args)}</div><div className="mt-1 mono text-lime">Output: {JSON.stringify(test.expected)}</div></div>)}</div> : <div className="text-muted">Start the Python runner to load public test cases.</div>
            : result ? <div className="space-y-2">
              {result.error ? <div className="text-[#b8c0c8]"><AlertTriangle className="mr-1 inline" size={13} />{result.error}</div> : <>
                <div className={result.status === 'accepted' ? 'text-lime' : 'text-[#b8c0c8]'}>
                  {result.status === 'accepted' ? <CheckCircle2 className="mr-1 inline" size={13} /> : <XCircle className="mr-1 inline" size={13} />}
                  {result.status === 'accepted' ? 'All tests passed' : `${result.passed} / ${result.total} tests passed`}
                  <span className="ml-3 text-muted">{result.runtime_ms} ms</span>
                </div>
                <div className="flex flex-wrap gap-2">{result.results?.map((test, index) => <span key={index} className={`rounded border px-2 py-1 ${test.passed ? 'border-lime/20 text-lime' : 'border-red-400/20 text-red-300'}`}>{test.passed ? '✓' : '×'} {test.name}</span>)}</div>
                {result.mode === 'local-dev' && <div className="text-[#b8c0c8]">Local development execution mode. Not secure for public deployment.</div>}
              </>}
            </div> : <div className="text-muted">Run your code to see test results.</div>}
        </div>
      </div>
    </div>
  );
}
