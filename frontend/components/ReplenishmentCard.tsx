'use client';
import { useState } from 'react';
import { ShoppingCart, X, CheckCircle } from 'lucide-react';
import { formatCurrency, daysUntil } from '@/lib/utils';
import { replenishmentApi } from '@/lib/api';

interface Prediction {
  _id: string; productName: string; category: string;
  predictedDepletionDate: string; confidenceScore: number;
  suggestedQuantity: number; status: 'overdue' | 'due_soon' | 'upcoming';
  productId?: { price: number; unit: string; image: string; brand: string };
}

const statusStyle: Record<string, { color: string; bg: string; dot: string; label: string }> = {
  overdue:  { color: '#ef4444', bg: 'rgba(239,68,68,0.1)',   dot: '#ef4444', label: 'Likely empty' },
  due_soon: { color: '#f59e0b', bg: 'rgba(245,158,11,0.1)',  dot: '#f59e0b', label: 'Running low' },
  upcoming: { color: '#22c55e', bg: 'rgba(34,197,94,0.1)',   dot: '#22c55e', label: 'Low soon' },
};

export default function ReplenishmentCard({ prediction, onDismiss }: { prediction: Prediction; onDismiss: (id: string) => void }) {
  const [ordering, setOrdering] = useState(false);
  const [ordered, setOrdered] = useState(false);

  const days = daysUntil(prediction.predictedDepletionDate);
  const st = statusStyle[prediction.status] || statusStyle.upcoming;
  const price = prediction.productId?.price ?? 0;

  async function handleDismiss() {
    try { await replenishmentApi.dismiss(prediction._id); } catch {}
    onDismiss(prediction._id);
  }

  async function handleReorder() {
    setOrdering(true);
    await new Promise(r => setTimeout(r, 1000));
    setOrdered(true); setOrdering(false);
  }

  if (ordered) return (
    <div style={{ padding: '16px', borderRadius: 12, background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)', display: 'flex', alignItems: 'center', gap: 10 }}>
      <CheckCircle size={18} color="#22c55e" />
      <div>
        <p style={{ fontSize: 13, fontWeight: 600, color: '#22c55e' }}>Added to orders!</p>
        <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{prediction.productName}</p>
      </div>
    </div>
  );

  return (
    <div style={{
      padding: '16px', borderRadius: 12, background: 'var(--bg-card)',
      border: '1px solid var(--border)', position: 'relative',
      transition: 'border-color 0.2s',
    }}>
      {/* Dismiss */}
      <button onClick={handleDismiss} style={{
        position: 'absolute', top: 10, right: 10,
        background: 'none', border: 'none', cursor: 'pointer',
        color: 'var(--text-muted)', padding: 2, borderRadius: 4,
      }}><X size={13} /></button>

      {/* Status pill */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
        <div style={{ width: 7, height: 7, borderRadius: '50%', background: st.dot, flexShrink: 0 }} />
        <span style={{ fontSize: 11, fontWeight: 600, color: st.color, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          {st.label}{days > 0 ? ` · ${days}d` : ''}
        </span>
        <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>
          {prediction.confidenceScore}% confidence
        </span>
      </div>

      {/* Product info */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 10, overflow: 'hidden', flexShrink: 0,
          background: 'var(--bg-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {prediction.productId?.image
            ? <img src={prediction.productId.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : <span style={{ fontSize: 20 }}>📦</span>}
        </div>
        <div style={{ minWidth: 0 }}>
          <p style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {prediction.productName}
          </p>
          <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{prediction.category}</p>
        </div>
      </div>

      {/* Price + CTA */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          {price > 0 && <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>{formatCurrency(price)}</span>}
          <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 4 }}>× {prediction.suggestedQuantity}</span>
        </div>
        <button onClick={handleReorder} disabled={ordering} style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '7px 14px', borderRadius: 8,
          background: '#f59e0b', color: '#000', border: 'none',
          fontSize: 12, fontWeight: 700, cursor: ordering ? 'not-allowed' : 'pointer',
          opacity: ordering ? 0.7 : 1, transition: 'all 0.15s',
        }}>
          {ordering ? <div style={{ width: 12, height: 12, borderRadius: '50%', border: '2px solid #0003', borderTopColor: '#000', animation: 'spin 0.6s linear infinite' }} />
            : <ShoppingCart size={12} />}
          {ordering ? 'Adding…' : 'Reorder'}
        </button>
      </div>
    </div>
  );
}
