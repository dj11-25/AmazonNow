'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Clock, TrendingUp, ShoppingBag, ChevronLeft, ChevronRight } from 'lucide-react';
import { historyApi } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency, formatDate } from '@/lib/utils';

interface HistoryItem { productId: string; productName: string; category: string; quantity: number; price: number; unit?: string }
interface HistoryRecord { _id: string; orderId: string; items: HistoryItem[]; totalAmount: number; purchasedAt: string; source: string }

export default function HistoryPage() {
  const { user, demoLogin, loading: authLoading } = useAuth();
  const router = useRouter();
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const PER_PAGE = 10;

  useEffect(() => {
    if (!authLoading && user) {
      setLoading(true);
      historyApi.list(page).then(r => { setHistory(r.data.history || []); setTotal(r.data.pagination?.total || 0); }).finally(() => setLoading(false));
    } else if (!authLoading && !user) setLoading(false);
  }, [user, authLoading, page]);

  const totalSpend = history.reduce((s, r) => s + r.totalAmount, 0);
  const totalItems = history.reduce((s, r) => s + r.items.length, 0);
  const avgOrder = totalSpend / Math.max(history.length, 1);

  const catMap: Record<string, number> = {};
  for (const rec of history) for (const it of rec.items) catMap[it.category] = (catMap[it.category] || 0) + it.price * it.quantity;
  const topCats = Object.entries(catMap).sort(([,a],[,b]) => b - a).slice(0, 5);

  if (!authLoading && !user) return (
    <div style={{ minHeight: '65vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 40, textAlign: 'center' }}>
      <Clock size={44} color="var(--text-muted)" />
      <h2 style={{ fontSize: 20, fontWeight: 800 }}>Purchase History</h2>
      <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Login to view your history</p>
      <button onClick={() => demoLogin()} style={{ padding: '11px 28px', borderRadius: 10, background: '#f59e0b', color: '#000', border: 'none', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
        Demo Login
      </button>
    </div>
  );

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '40px 20px 80px' }}>

      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 36 }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.5px', marginBottom: 4 }}>Purchase History</h1>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Your complete purchase timeline</p>
      </div>

      {/* Stats */}
      {!loading && history.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10, marginBottom: 32 }}>
          {[
            { label: 'Orders',      value: history.length },
            { label: 'Total Spent', value: formatCurrency(totalSpend) },
            { label: 'Avg Order',   value: formatCurrency(avgOrder) },
            { label: 'Items',       value: totalItems },
          ].map(s => (
            <div key={s.label} style={{ padding: '18px 12px', textAlign: 'center', background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)' }}>
              <p style={{ fontSize: 20, fontWeight: 800, color: '#f59e0b', letterSpacing: '-0.5px' }}>{s.value}</p>
              <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3, fontWeight: 500 }}>{s.label}</p>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 20 }} className="hist-grid">

        {/* History list */}
        <div>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 110 }} />)}
            </div>
          ) : history.length === 0 ? (
            <div style={{ padding: '60px 20px', textAlign: 'center', background: 'var(--bg-card)', borderRadius: 14, border: '1px solid var(--border)' }}>
              <ShoppingBag size={36} color="var(--text-muted)" style={{ margin: '0 auto 12px' }} />
              <p style={{ fontWeight: 700, marginBottom: 6 }}>No history yet</p>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>Your purchases will appear here</p>
              <button onClick={() => router.push('/')} style={{ padding: '10px 24px', borderRadius: 10, background: '#f59e0b', color: '#000', border: 'none', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                Start Shopping
              </button>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {history.map(rec => (
                  <div key={rec._id} style={{ padding: '16px 18px', borderRadius: 12, background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                      <div>
                        <p style={{ fontFamily: 'monospace', fontSize: 11, color: '#f59e0b', fontWeight: 700, marginBottom: 2 }}>{rec.orderId}</p>
                        <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{formatDate(rec.purchasedAt)}</p>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <p style={{ fontWeight: 800, fontSize: 16 }}>{formatCurrency(rec.totalAmount)}</p>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>{rec.items.length} items</p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {rec.items.slice(0, 3).map((it, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-soft)' }}>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, marginRight: 8 }}>{it.productName}</span>
                          <span style={{ flexShrink: 0, color: 'var(--text-muted)' }}>×{it.quantity} · {formatCurrency(it.price * it.quantity)}</span>
                        </div>
                      ))}
                      {rec.items.length > 3 && <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>+{rec.items.length - 3} more items</p>}
                    </div>
                    <div style={{ marginTop: 10 }}>
                      <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 99, border: '1px solid var(--border)', color: 'var(--text-muted)', textTransform: 'capitalize', fontWeight: 500 }}>{rec.source}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {total > PER_PAGE && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 16 }}>
                  <button onClick={() => setPage(p => Math.max(1,p-1))} disabled={page === 1} style={{ width: 34, height: 34, borderRadius: 8, border: '1px solid var(--border)', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', opacity: page === 1 ? 0.3 : 1 }}>
                    <ChevronLeft size={15} />
                  </button>
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Page {page} of {Math.ceil(total / PER_PAGE)}</span>
                  <button onClick={() => setPage(p => p+1)} disabled={page >= Math.ceil(total / PER_PAGE)} style={{ width: 34, height: 34, borderRadius: 8, border: '1px solid var(--border)', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', opacity: page >= Math.ceil(total / PER_PAGE) ? 0.3 : 1 }}>
                    <ChevronRight size={15} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Spend analytics */}
        {!loading && topCats.length > 0 && (
          <div className="spend-col">
            <div style={{ padding: '20px', borderRadius: 14, background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
                <TrendingUp size={15} color="#f59e0b" />
                <h3 style={{ fontWeight: 700, fontSize: 14 }}>Spend by Category</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {topCats.map(([cat, amt]) => {
                  const pct = Math.round((amt / totalSpend) * 100);
                  return (
                    <div key={cat}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
                        <span style={{ color: 'var(--text-soft)', fontWeight: 500 }}>{cat}</span>
                        <span style={{ fontWeight: 700, color: '#f59e0b', fontSize: 12 }}>{pct}%</span>
                      </div>
                      <div style={{ height: 5, background: 'var(--bg-hover)', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${pct}%`, background: 'linear-gradient(90deg,#f59e0b,#f97316)', borderRadius: 99, transition: 'width 0.5s ease' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @media (min-width: 640px) {
          .hist-grid { grid-template-columns: 1fr 240px !important; }
        }
      `}</style>
    </div>
  );
}
