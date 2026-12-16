import React, { useEffect, useState, useRef } from 'react';
import { BrainCircuit, Send } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import client from '../../api/client';
import Card from '../../components/ui/Card';
import PageHeader from '../../components/ui/PageHeader';
import SectionHeader from '../../components/ui/SectionHeader';
import { formatCurrency } from '../../utils/format';

interface RiskStudent {
  id: string;
  name: string;
  roll_number: string;
  department: string;
  batch: string;
  attendance_pct: number;
  avg_score: number;
  risk_level: 'High' | 'Medium';
  risk_factors: string[];
}

interface FeeDefaultStudent {
  id: string;
  name: string;
  roll_number: string;
  department: string;
  overdue_count: number;
  pending_amount: number;
  last_paid_date: string | null;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const riskBadge = (level: string) =>
  level === 'High'
    ? 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400'
    : 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400';

const AIInsights: React.FC = () => {
  const [riskStudents, setRiskStudents] = useState<RiskStudent[]>([]);
  const [feeDefaults, setFeeDefaults] = useState<FeeDefaultStudent[]>([]);
  const [loadingRisk, setLoadingRisk] = useState(true);
  const [loadingFee, setLoadingFee] = useState(true);

  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: 'Hi! Ask me anything about your university data — e.g. "Which department has the most at-risk students?"' },
  ]);
  const [input, setInput] = useState('');
  const [asking, setAsking] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    client.get('/ai/risk-students', { ui: { silent: true } } as any)
      .then((r) => setRiskStudents(r.data.data.students ?? []))
      .catch(() => {})
      .finally(() => setLoadingRisk(false));

    client.get('/ai/fee-defaults', { ui: { silent: true } } as any)
      .then((r) => setFeeDefaults(r.data.data.students ?? []))
      .catch(() => {})
      .finally(() => setLoadingFee(false));
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    const q = input.trim();
    if (!q || asking) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: q }]);
    setAsking(true);

    // Build a compact context summary to send with the question
    const context = {
      atRiskCount: riskStudents.length,
      highRiskCount: riskStudents.filter((s) => s.risk_level === 'High').length,
      feeDefaultCount: feeDefaults.length,
      totalPendingAmount: feeDefaults.reduce((s, r) => s + r.pending_amount, 0),
      atRiskStudents: riskStudents.map((s) => ({
        name: s.name,
        roll_number: s.roll_number,
        department: s.department,
        batch: s.batch,
        attendance_pct: s.attendance_pct,
        avg_score: s.avg_score,
        risk_level: s.risk_level,
        risk_factors: s.risk_factors,
      })),
      feeDefaulters: feeDefaults.map((s) => ({
        name: s.name,
        roll_number: s.roll_number,
        department: s.department,
        overdue_count: s.overdue_count,
        pending_amount: s.pending_amount,
      })),
    };

    try {
      const res = await client.post('/ai/ask', { question: q, context }, { ui: { silent: true } } as any);
      setMessages((prev) => [...prev, { role: 'assistant', content: res.data.data.answer }]);
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? 'Sorry, I could not process that request.';
      setMessages((prev) => [...prev, { role: 'assistant', content: `Error: ${msg}` }]);
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="AI Insights"
        description="Rule-based risk detection and AI-powered data assistant."
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* At-Risk Students */}
        <Card className="p-6">
          <SectionHeader
            title="At-Risk Students"
            description="Attendance < 75% or average score < 50%"
            right={
              loadingRisk
                ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600" />
                : <span className="text-xs font-bold text-slate-500">{riskStudents.length} flagged</span>
            }
          />
          <div className="mt-4 space-y-2 max-h-96 overflow-y-auto pr-1">
            {loadingRisk && <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>}
            {!loadingRisk && riskStudents.length === 0 && (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">No at-risk students found.</p>
            )}
            {riskStudents.map((s) => (
              <div key={s.id} className="flex items-start justify-between rounded-xl border border-slate-200/60 dark:border-slate-800/60 p-3 gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{s.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{s.roll_number} · {s.department}</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {s.risk_factors.map((f) => (
                      <span key={f} className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded px-1.5 py-0.5">{f}</span>
                    ))}
                  </div>
                </div>
                <span className={`shrink-0 text-xs font-bold px-2 py-1 rounded-full ${riskBadge(s.risk_level)}`}>
                  {s.risk_level}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Fee Default Risk */}
        <Card className="p-6">
          <SectionHeader
            title="Fee Default Risk"
            description="Students with overdue pending fees"
            right={
              loadingFee
                ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600" />
                : <span className="text-xs font-bold text-slate-500">{feeDefaults.length} flagged</span>
            }
          />
          <div className="mt-4 space-y-2 max-h-96 overflow-y-auto pr-1">
            {loadingFee && <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>}
            {!loadingFee && feeDefaults.length === 0 && (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">No fee defaults found.</p>
            )}
            {feeDefaults.map((s) => (
              <div key={s.id} className="flex items-start justify-between rounded-xl border border-slate-200/60 dark:border-slate-800/60 p-3 gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{s.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{s.roll_number} · {s.department}</p>
                  <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">{s.overdue_count} overdue fee{s.overdue_count > 1 ? 's' : ''}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold text-red-600 dark:text-red-400">{formatCurrency(s.pending_amount)}</p>
                  <p className="text-xs text-slate-400">pending</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* AI Chat Widget */}
      <Card className="p-6">
        <SectionHeader
          title="AI Assistant"
          description="Ask natural language questions about your university data"
          right={<BrainCircuit className="w-4 h-4 text-violet-500" />}
        />
        <div className="mt-4 flex flex-col h-80">
          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white rounded-br-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white rounded-bl-sm prose prose-sm dark:prose-invert max-w-none'
                }`}>
                  {m.role === 'user' ? m.content : (
                    <ReactMarkdown>{m.content}</ReactMarkdown>
                  )}
                </div>
              </div>
            ))}
            {asking && (
              <div className="flex justify-start">
                <div className="bg-slate-100 dark:bg-slate-800 rounded-2xl rounded-bl-sm px-4 py-2.5">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600" />
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
          <div className="mt-3 flex gap-2">
            <input
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Ask about your data..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              disabled={asking}
            />
            <button
              onClick={sendMessage}
              disabled={asking || !input.trim()}
              className="rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-4 py-2 text-white transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default AIInsights;
