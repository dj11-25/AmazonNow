'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Sparkles, ArrowRight, RefreshCw } from 'lucide-react';
import { cartApi, replenishmentApi } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { SUGGESTED_PROMPTS, INTENT_ICONS, formatCurrency } from '@/lib/utils';
import AITypingIndicator from '@/components/AITypingIndicator';
import ReplenishmentCard from '@/components/ReplenishmentCard';

interface Prediction {
  _id: string; productName: string; category: string;
  predictedDepletionDate: string; confidenceScore: number;
  suggestedQuantity: number; status: 'overdue' | 'due_soon' | 'upcoming';
  productId?: { price: number; unit: string; image: string; brand: string };
}

type Step = 'idle' | 'detecting' | 'clarifying' | 'generating';

export default function HomePage() {
  const router = useRouter();
  const { user } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [step, setStep] = useState<Step>('idle');
  const [error, setError] = useState('');

  const [clarificationQuestions, setClarificationQuestions] = useState<string[]>([]);
  const [clarificationAnswers, setClarificationAnswers] = useState<string[]>([]);
  const [currentClarificationIdx, setCurrentClarificationIdx] = useState(0);
  const [answerInput, setAnswerInput] = useState('');
  const [pendingIntent, setPendingIntent] = useState<{ intent: string; intentLabel: string } | null>(null);

  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [replenishLoading, setReplenishLoading] = useState(false);

  useEffect(() => { if (user) fetchReplenishment(); }, [user]);

  async function fetchReplenishment() {
    setReplenishLoading(true);
    try { const r = await replenishmentApi.getPredictions(); setPredictions(r.data.predictions || []); }
    catch {}
    finally { setReplenishLoading(false); }
  }

  async function handleSearch(e?: React.FormEvent) {
    e?.preventDefault();
    const q = query.trim();
    if (!q) return;
    setStep('detecting'); setError('');
    setClarificationQuestions([]); setClarificationAnswers([]);
    setCurrentClarificationIdx(0); setPendingIntent(null);
    try {
      const res = await cartApi.generateCart(q, []);
      const data = res.data;
      if (data.status === 'needs_clarification') {
        setClarificationQuestions(data.clarificationQuestions || []);
        setPendingIntent(data.intent);
        setStep('clarifying'); return;
      }
      localStorage.setItem('ic_cart', JSON.stringify(data));
      router.push(`/basket?cartId=${data.cartId}`);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Something went wrong. Please try again.');
      setStep('idle');
    }
  }

  async function handleClarificationAnswer() {
    if (!answerInput.trim()) return;
    const updated = [...clarificationAnswers, answerInput.trim()];
    setClarificationAnswers(updated); setAnswerInput('');
    if (currentClarificationIdx < clarificationQuestions.length - 1) {
      setCurrentClarificationIdx(i => i + 1); return;
    }
    setStep('generating');
    const clarifications = clarificationQuestions.map((q, i) => ({ question: q, answer: updated[i] || '' }));
    try {
      const res = await cartApi.generateCart(query, clarifications);
      localStorage.setItem('ic_cart', JSON.stringify(res.data));
      router.push(`/basket?cartId=${res.data.cartId}`);
    } catch { setError('Generation failed.'); setStep('idle'); }
  }

  function skipClarification() {
    const partial = clarificationQuestions.map((q, i) => ({ question: q, answer: clarificationAnswers[i] || '' }));
    setStep('generating');
    cartApi.generateCart(query, partial)
      .then(r => { localStorage.setItem('ic_cart', JSON.stringify(r.data)); router.push(`/basket?cartId=${r.data.cartId}`); })
      .catch(() => { setError('Generation failed.'); setStep('idle'); });
  }

  const isLoading = step === 'detecting' || step === 'generating';

  const scenarios = [
    { intent: 'monthly_groceries', label: 'Monthly Groceries', query: 'Need groceries for a month for family of 4' },
    { intent: 'guests_arriving',   label: 'Guests Arriving',   query: 'Guests are arriving in 1 hour' },
    { intent: 'cold_fever',        label: 'Cold & Fever',      query: 'I have a headache and fever' },
    { intent: 'road_trip',         label: 'Road Trip',         query: 'Planning a road trip for 2 days' },
    { intent: 'baby_care',         label: 'Baby Care',         query: 'Baby needs care supplies for a month' },
    { intent: 'pet_care',          label: 'Pet Supplies',      query: 'My dog needs monthly supplies' },
    { intent: 'exam_night',        label: 'Exam Night',        query: 'Exam night fuel and study essentials' },
    { intent: 'restock_essentials',label: 'Restock Home',      query: 'Restock all household essentials' },
  ];

  return (
    <div style={{ width: '100%' }}>

      {/* ── Hero ── */}
      <section style={{ padding: '72px 20px 48px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        {/* Ambient glow */}
        <div style={{ position: 'absolute', top: '30%', left: '50%', transform: 'translate(-50%,-50%)', width: 500, height: 220, background: 'radial-gradient(ellipse,rgba(245,158,11,0.08) 0%,transparent 70%)', pointerEvents: 'none' }} />

        <div style={{ maxWidth: 640, margin: '0 auto', position: 'relative' }}>

          {/* Pill badge */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 14px', borderRadius: 99, background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.25)', marginBottom: 28 }}>
            <Sparkles size={12} color="#f59e0b" />
            <span style={{ fontSize: 12, fontWeight: 600, color: '#f59e0b', letterSpacing: '0.3px' }}>
              Amazon HackOn 2026 · AI Intent Commerce
            </span>
          </div>

          {/* Headline */}
          <h1 style={{ fontSize: 'clamp(36px,6vw,56px)', fontWeight: 800, lineHeight: 1.12, letterSpacing: '-1.5px', marginBottom: 14, color: 'var(--text)' }}>
            Shop <span className="gradient-text">outcomes</span>,<br />not products.
          </h1>
          <p style={{ fontSize: 16, color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: 36, fontWeight: 400 }}>
            Describe what you need in plain language.<br />
            AI builds your complete shopping basket in seconds.
          </p>

          {/* Search bar */}
          <form onSubmit={handleSearch}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10,
              background: 'var(--bg-card)', border: `2px solid ${isLoading ? 'rgba(245,158,11,0.5)' : 'var(--border)'}`,
              borderRadius: 16, padding: '12px 12px 12px 18px',
              boxShadow: '0 4px 24px rgba(0,0,0,0.3)',
              transition: 'border-color 0.2s',
            }}>
              {isLoading
                ? <div style={{ width: 18, height: 18, borderRadius: '50%', border: '2px solid rgba(245,158,11,0.3)', borderTopColor: '#f59e0b', animation: 'spin 0.7s linear infinite', flexShrink: 0 }} />
                : <Search size={18} color="var(--text-muted)" style={{ flexShrink: 0 }} />}
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="What do you need today?"
                disabled={isLoading}
                autoFocus
                style={{
                  flex: 1, background: 'transparent', border: 'none', outline: 'none',
                  fontSize: 15, color: 'var(--text)', fontFamily: 'inherit', fontWeight: 400,
                }}
              />
              <button type="submit" disabled={!query.trim() || isLoading} style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '9px 18px', borderRadius: 10,
                background: query.trim() && !isLoading ? '#f59e0b' : 'var(--bg-hover)',
                color: query.trim() && !isLoading ? '#000' : 'var(--text-muted)',
                border: 'none', fontSize: 13, fontWeight: 700, cursor: query.trim() && !isLoading ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s', flexShrink: 0,
              }}>
                <Sparkles size={13} />
                <span className="hidden sm:inline">Generate</span>
                <ArrowRight size={13} className="sm:hidden" />
              </button>
            </div>
          </form>

          {/* Error */}
          {error && <p style={{ marginTop: 10, fontSize: 13, color: 'var(--red)', textAlign: 'center' }}>{error}</p>}

          {/* AI Loading */}
          {(step === 'detecting' || step === 'generating') && (
            <div style={{ marginTop: 14 }}>
              <AITypingIndicator message={step === 'detecting' ? 'Understanding your intent…' : 'Building your complete basket…'} />
            </div>
          )}

          {/* Clarification */}
          {step === 'clarifying' && clarificationQuestions.length > 0 && (
            <div style={{ marginTop: 14, padding: '18px', borderRadius: 14, background: 'var(--bg-card)', border: '1px solid rgba(245,158,11,0.3)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'linear-gradient(135deg,#f59e0b,#f97316)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11 }}>✦</div>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#f59e0b' }}>{pendingIntent?.intentLabel} · Quick question</span>
                <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-muted)' }}>
                  {currentClarificationIdx + 1}/{clarificationQuestions.length}
                </span>
              </div>
              <p style={{ fontSize: 14, color: 'var(--text)', marginBottom: 12, fontWeight: 500 }}>
                {clarificationQuestions[currentClarificationIdx]}
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text" value={answerInput}
                  onChange={e => setAnswerInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleClarificationAnswer()}
                  placeholder="Type your answer…" autoFocus
                  style={{ flex: 1, background: 'var(--bg-hover)', border: '1px solid var(--border)', borderRadius: 10, padding: '9px 14px', fontSize: 13, color: 'var(--text)', fontFamily: 'inherit', outline: 'none' }}
                />
                <button onClick={handleClarificationAnswer} style={{ padding: '9px 16px', borderRadius: 10, background: '#f59e0b', color: '#000', border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>Next</button>
                <button onClick={skipClarification} style={{ padding: '9px 14px', borderRadius: 10, border: '1px solid var(--border)', background: 'none', color: 'var(--text-muted)', fontSize: 12, cursor: 'pointer' }}>Skip</button>
              </div>
            </div>
          )}

          {/* Suggested prompts */}
          {step === 'idle' && (
            <div style={{ marginTop: 24 }}>
              <p style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: 600, marginBottom: 12 }}>Try asking for…</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
                {SUGGESTED_PROMPTS.map(p => (
                  <button key={p.label} onClick={() => { setQuery(p.label); setTimeout(() => inputRef.current?.focus(), 50); }} style={{
                    display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 99,
                    background: 'var(--bg-card)', border: '1px solid var(--border)',
                    fontSize: 12, color: 'var(--text-soft)', cursor: 'pointer',
                    fontFamily: 'inherit', fontWeight: 500, transition: 'all 0.15s',
                  }}>
                    <span>{p.icon}</span>{p.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── How it works ── */}
      <section style={{ maxWidth: 700, margin: '0 auto', padding: '0 20px 60px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
          {[
            { n: '01', icon: '💬', title: 'Describe',  sub: 'Type what you need in plain language' },
            { n: '02', icon: '✦',  title: 'AI Builds', sub: 'Gemini generates a complete basket' },
            { n: '03', icon: '⚡', title: 'Checkout',  sub: 'Review and order in one tap' },
          ].map(s => (
            <div key={s.n} style={{ padding: '20px', borderRadius: 14, background: 'var(--bg-card)', border: '1px solid var(--border)', textAlign: 'center' }}>
              <div style={{ fontSize: 26, marginBottom: 8 }}>{s.icon}</div>
              <p style={{ fontSize: 10, color: '#f59e0b', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 4 }}>{s.n}</p>
              <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>{s.title}</p>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>{s.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Smart Replenishment ── */}
      <section style={{ maxWidth: 700, margin: '0 auto', padding: '0 20px 60px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div>
            <h2 className="section-heading">Smart Replenishment</h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
              {user ? 'Based on your purchase history' : 'Login to see personalised predictions'}
            </p>
          </div>
          {user && (
            <button onClick={fetchReplenishment} disabled={replenishLoading} style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8,
              border: '1px solid var(--border)', background: 'none', color: 'var(--text-muted)',
              fontSize: 12, cursor: 'pointer', fontFamily: 'inherit',
            }}>
              <RefreshCw size={12} style={{ animation: replenishLoading ? 'spin 1s linear infinite' : 'none' }} />
              Refresh
            </button>
          )}
        </div>

        {!user ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 10 }}>
            {[
              { name: 'Toothpaste', cat: 'Personal Care', score: 92, status: 'due_soon', days: 3 },
              { name: 'Detergent',  cat: 'Cleaning',       score: 87, status: 'overdue',  days: -1 },
              { name: 'Dustbin Bags',cat: 'Household',     score: 78, status: 'upcoming', days: 7 },
            ].map(m => (
              <div key={m.name} style={{ padding: '14px', borderRadius: 12, background: 'var(--bg-card)', border: '1px dashed var(--border)', opacity: 0.6 }}>
                <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 2 }}>{m.name}</p>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>{m.cat}</p>
                <p style={{ fontSize: 12, color: m.status === 'overdue' ? '#ef4444' : m.status === 'due_soon' ? '#f59e0b' : '#22c55e', fontWeight: 600 }}>
                  {m.status === 'overdue' ? '● Likely empty' : m.status === 'due_soon' ? '● Running low' : '● Low soon'}
                </p>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>Login to enable</p>
              </div>
            ))}
          </div>
        ) : replenishLoading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 10 }}>
            {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 120 }} />)}
          </div>
        ) : predictions.length === 0 ? (
          <div style={{ padding: '40px 20px', textAlign: 'center', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14 }}>
            <p style={{ fontSize: 28, marginBottom: 10 }}>🔮</p>
            <p style={{ fontWeight: 600, marginBottom: 4 }}>No predictions yet</p>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Make a few orders and we'll predict what runs out next.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 10 }}>
            {predictions.slice(0, 6).map(p => (
              <ReplenishmentCard key={p._id} prediction={p} onDismiss={id => setPredictions(ps => ps.filter(x => x._id !== id))} />
            ))}
          </div>
        )}
      </section>

      {/* ── Demo Scenarios ── */}
      <section style={{ maxWidth: 700, margin: '0 auto', padding: '0 20px 80px' }}>
        <h2 className="section-heading" style={{ marginBottom: 6 }}>Demo Scenarios</h2>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>Click any to see AI in action</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 10 }}>
          {scenarios.map(s => (
            <button key={s.intent} onClick={() => { setQuery(s.query); setTimeout(() => inputRef.current?.focus(), 50); }} style={{
              padding: '18px 14px', borderRadius: 12, background: 'var(--bg-card)',
              border: '1px solid var(--border)', cursor: 'pointer', textAlign: 'center',
              fontFamily: 'inherit', transition: 'all 0.2s', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
            }}>
              <span style={{ fontSize: 28 }}>{INTENT_ICONS[s.intent]}</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{s.label}</span>
            </button>
          ))}
        </div>
      </section>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        button:hover { opacity: 0.88; }
      `}</style>
    </div>
  );
}
