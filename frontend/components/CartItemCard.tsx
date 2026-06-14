'use client';
import { useState } from 'react';
import { Minus, Plus, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { formatCurrency, truncate } from '@/lib/utils';

interface Alternative { tier: string; name: string; brand?: string; price: number }
interface CartItem {
  productId?: string; name: string; brand?: string; category?: string;
  price: number; quantity: number; unit?: string; image?: string;
  reason?: string; alternatives?: Alternative[];
}

const tierStyle: Record<string, { color: string; bg: string }> = {
  budget:   { color: '#60a5fa', bg: 'rgba(96,165,250,0.08)' },
  standard: { color: '#34d399', bg: 'rgba(52,211,153,0.08)' },
  premium:  { color: '#f59e0b', bg: 'rgba(245,158,11,0.08)' },
};

export default function CartItemCard({ item, index, onQuantityChange, onRemove, onSwap }: {
  item: CartItem; index: number;
  onQuantityChange: (i: number, delta: number) => void;
  onRemove: (i: number) => void;
  onSwap?: (i: number, alt: Alternative) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div style={{
      borderRadius: 12, background: 'var(--bg-card)',
      border: '1px solid var(--border)', overflow: 'hidden',
      transition: 'border-color 0.2s',
    }}>
      {/* Main row */}
      <div style={{ display: 'flex', gap: 12, padding: '14px 16px', alignItems: 'flex-start' }}>
        {/* Image */}
        <div style={{
          width: 56, height: 56, borderRadius: 10, overflow: 'hidden', flexShrink: 0,
          background: 'var(--bg-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {item.image
            ? <img src={item.image} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : <span style={{ fontSize: 22 }}>🛍️</span>}
        </div>

        {/* Info */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 2 }}>
            <div style={{ minWidth: 0 }}>
              <p style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {item.name}
              </p>
              <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{item.brand}{item.unit ? ` · ${item.unit}` : ''}</p>
            </div>
            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <p style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>{formatCurrency(item.price * item.quantity)}</p>
              <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>{formatCurrency(item.price)} ea.</p>
            </div>
          </div>

          {/* Controls row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
            {/* Qty */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 0, background: 'var(--bg-hover)', borderRadius: 8, border: '1px solid var(--border)' }}>
              <button onClick={() => onQuantityChange(index, -1)} style={{ width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-soft)' }}>
                <Minus size={12} />
              </button>
              <span style={{ width: 28, textAlign: 'center', fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{item.quantity}</span>
              <button onClick={() => onQuantityChange(index, 1)} style={{ width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-soft)' }}>
                <Plus size={12} />
              </button>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              {item.reason && (
                <button onClick={() => setOpen(!open)} style={{
                  display: 'flex', alignItems: 'center', gap: 4, padding: '4px 8px', borderRadius: 6,
                  background: 'none', border: '1px solid var(--border)', cursor: 'pointer',
                  fontSize: 11, color: 'var(--text-muted)', fontWeight: 500,
                }}>
                  Why? {open ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                </button>
              )}
              <button onClick={() => onRemove(index)} style={{ padding: 6, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', borderRadius: 6 }}>
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Expanded panel */}
      {open && (
        <div style={{ padding: '12px 16px 14px', borderTop: '1px solid var(--border-soft)', background: 'rgba(245,158,11,0.03)' }}>
          {item.reason && (
            <div style={{ display: 'flex', gap: 8, marginBottom: item.alternatives?.length ? 12 : 0 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#f59e0b', background: 'rgba(245,158,11,0.12)', padding: '2px 6px', borderRadius: 4, flexShrink: 0, marginTop: 1 }}>AI</span>
              <p style={{ fontSize: 13, color: 'var(--text-soft)', lineHeight: 1.5 }}>{item.reason}</p>
            </div>
          )}
          {item.alternatives && item.alternatives.length > 0 && (
            <>
              <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>Alternatives</p>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {item.alternatives.map(alt => {
                  const ts = tierStyle[alt.tier] || tierStyle.standard;
                  return (
                    <button key={alt.tier} onClick={() => onSwap?.(index, alt)} style={{
                      display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 7,
                      background: ts.bg, border: `1px solid ${ts.color}30`, cursor: 'pointer',
                      fontSize: 12, color: ts.color, fontWeight: 500, transition: 'opacity 0.15s',
                    }}>
                      <span style={{ textTransform: 'capitalize' }}>{alt.tier}:</span>
                      <span>{truncate(alt.name, 18)}</span>
                      <span style={{ fontWeight: 700 }}>· {formatCurrency(alt.price)}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
