'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Sparkles, ShoppingBag, RefreshCw, ChevronRight, CheckCircle, AlertCircle, Send, Package } from 'lucide-react';
import { cartApi, ordersApi } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency, INTENT_ICONS } from '@/lib/utils';
import CartItemCard from '@/components/CartItemCard';
import AITypingIndicator from '@/components/AITypingIndicator';

interface Alternative { tier: string; name: string; brand?: string; price: number }
interface CartItem { productId?: string; name: string; brand?: string; category?: string; price: number; quantity: number; unit?: string; image?: string; reason?: string; alternatives?: Alternative[] }
interface Cart { cartId?: string; _id?: string; intent: string; intentLabel: string; aiSummary: string; items: CartItem[]; estimatedTotal: number }

export default function BasketPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, demoLogin } = useAuth();
  const cartId = searchParams.get('cartId');

  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refineInput, setRefineInput] = useState('');
  const [refining, setRefining] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkedOut, setCheckedOut] = useState<{ orderId: string; estimatedDelivery: string } | null>(null);

  const fetchCart = useCallback(async () => {
    if (!cartId) {
      const s = localStorage.getItem('ic_cart');
      if (s) { try { setCart(JSON.parse(s)); } catch {} }
      setLoading(false); return;
    }
    try { const r = await cartApi.getCart(cartId); setCart({ ...r.data, cartId: r.data._id }); }
    catch { const s = localStorage.getItem('ic_cart'); if (s) setCart(JSON.parse(s)); else setError('Cart not found'); }
    finally { setLoading(false); }
  }, [cartId]);

  useEffect(() => { fetchCart(); }, [fetchCart]);

  function handleQuantityChange(i: number, delta: number) {
    if (!cart) return;
    const items = [...cart.items];
    const nq = items[i].quantity + delta;
    if (nq <= 0) items.splice(i, 1); else items[i] = { ...items[i], quantity: nq };
    setCart({ ...cart, items, estimatedTotal: items.reduce((s, x) => s + x.price * x.quantity, 0) });
  }
  function handleRemove(i: number) {
    if (!cart) return;
    const items = cart.items.filter((_, idx) => idx !== i);
    setCart({ ...cart, items, estimatedTotal: items.reduce((s, x) => s + x.price * x.quantity, 0) });
  }
  function handleSwap(i: number, alt: Alternative) {
    if (!cart) return;
    const items = [...cart.items];
    items[i] = { ...items[i], name: alt.name, brand: alt.brand, price: alt.price };
    setCart({ ...cart, items, estimatedTotal: items.reduce((s, x) => s + x.price * x.quantity, 0) });
  }

  async function handleRefine(e: React.FormEvent) {
    e.preventDefault();
    if (!refineInput.trim() || !cart) return;
    setRefining(true);
    try {
      const id = cart.cartId || (cart as { _id?: string })._id || '';
      const r = await cartApi.refineCart(id, refineInput);
      setCart(p => p ? { ...p, items: r.data.items, estimatedTotal: r.data.estimatedTotal, aiSummary: r.data.aiSummary } : p);
      setRefineInput('');
    } catch {}
    finally { setRefining(false); }
  }

  async function handleCheckout() {
    if (!user) { const r = await demoLogin(); if (!r.success) return; }
    setCheckingOut(true);
    try {
      const id = cart?.cartId || (cart as { _id?: string } | null)?._id || '';
      const r = await ordersApi.checkout(id);
      setCheckedOut({ orderId: r.data.orderId, estimatedDelivery: r.data.estimatedDelivery });
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Checkout failed');
    } finally { setCheckingOut(false); }
  }

  /* ── Order success ── */
  if (checkedOut) return (
    <div style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
      <div style={{ maxWidth: 400, width: '100%', textAlign: 'center' }}>
        <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'rgba(34,197,94,0.1)', border: '2px solid rgba(34,197,94,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
          <CheckCircle size={36} color="#22c55e" />
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8, letterSpacing: '-0.5px' }}>Order Placed! 🎉</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: 28, fontSize: 14 }}>Your basket is on its way.</p>
        <div style={{ padding: '20px', borderRadius: 14, background: 'var(--bg-card)', border: '1px solid var(--border)', marginBottom: 20, textAlign: 'left' }}>
          {[
            { label: 'Order ID', value: checkedOut.orderId, mono: true },
            { label: 'Delivery', value: new Date(checkedOut.estimatedDelivery).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) + ' today', mono: false },
            { label: 'Total', value: formatCurrency(cart?.estimatedTotal || 0), mono: false },
          ].map(r => (
            <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-soft)', fontSize: 14 }}>
              <span style={{ color: 'var(--text-muted)' }}>{r.label}</span>
              <span style={{ fontWeight: 700, fontFamily: r.mono ? 'monospace' : 'inherit', fontSize: r.mono ? 12 : 14, color: r.mono ? '#f59e0b' : 'var(--text)' }}>{r.value}</span>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={() => router.push('/orders')} style={{ flex: 1, padding: '12px', borderRadius: 10, border: '1px solid var(--border)', background: 'none', color: 'var(--text)', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Package size={14} /> Track Order
          </button>
          <button onClick={() => router.push('/')} style={{ flex: 1, padding: '12px', borderRadius: 10, background: '#f59e0b', color: '#000', border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
            Shop Again
          </button>
        </div>
      </div>
    </div>
  );

  /* ── Loading ── */
  if (loading) return (
    <div style={{ maxWidth: 700, margin: '0 auto', padding: '40px 20px' }}>
      <AITypingIndicator message="Loading your basket…" />
      <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 90 }} />)}
      </div>
    </div>
  );

  /* ── Error ── */
  if (error || !cart) return (
    <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 40, textAlign: 'center' }}>
      <AlertCircle size={40} color="#ef4444" />
      <h2 style={{ fontSize: 18, fontWeight: 700 }}>{error || 'No basket found'}</h2>
      <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Go back and describe what you need.</p>
      <button onClick={() => router.push('/')} style={{ padding: '10px 24px', borderRadius: 10, background: '#f59e0b', color: '#000', border: 'none', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
        Start Shopping
      </button>
    </div>
  );

  const subtotal = cart.estimatedTotal;
  const deliveryFee = subtotal > 499 ? 0 : 40;
  const total = subtotal + deliveryFee;

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', padding: '36px 20px 80px' }}>

      {/* Header */}
      <div style={{ marginBottom: 28, textAlign: 'center' }}>
        <span style={{ fontSize: 36, display: 'block', marginBottom: 8 }}>{INTENT_ICONS[cart.intent] || '🛒'}</span>
        <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.5px', marginBottom: 4 }}>{cart.intentLabel || 'Your AI Basket'}</h1>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{cart.items.length} items · {formatCurrency(subtotal)}</p>
      </div>

      {/* AI Summary */}
      {cart.aiSummary && (
        <div style={{ padding: '14px 16px', borderRadius: 12, background: 'rgba(245,158,11,0.05)', border: '1px solid rgba(245,158,11,0.2)', marginBottom: 24, display: 'flex', gap: 10, maxWidth: 700, margin: '0 auto 24px' }}>
          <span style={{ fontSize: 16, flexShrink: 0, marginTop: 1 }}>✦</span>
          <p style={{ fontSize: 13, color: 'var(--text-soft)', lineHeight: 1.6 }}>{cart.aiSummary}</p>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 24 }} className="basket-grid">
        {/* Items column */}
        <div style={{ minWidth: 0 }}>
          {/* Refine bar */}
          <form onSubmit={handleRefine} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <input
              type="text" value={refineInput} onChange={e => setRefineInput(e.target.value)}
              disabled={refining}
              placeholder='Ask AI: "remove rice", "add more snacks", "make it vegan"…'
              style={{ flex: 1, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: 'var(--text)', fontFamily: 'inherit', outline: 'none' }}
            />
            <button type="submit" disabled={!refineInput.trim() || refining} style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '10px 16px', borderRadius: 10,
              border: '1px solid var(--border)', background: 'var(--bg-card)', color: refineInput.trim() ? '#f59e0b' : 'var(--text-muted)',
              fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
            }}>
              {refining ? <RefreshCw size={13} style={{ animation: 'spin 0.6s linear infinite' }} /> : <Send size={13} />}
              {refining ? 'Refining…' : 'Refine'}
            </button>
          </form>

          {refining && <div style={{ marginBottom: 14 }}><AITypingIndicator message="Updating your basket…" /></div>}

          {/* Cart items */}
          {cart.items.length === 0 ? (
            <div style={{ padding: '48px 20px', textAlign: 'center', background: 'var(--bg-card)', borderRadius: 14, border: '1px solid var(--border)' }}>
              <ShoppingBag size={32} color="var(--text-muted)" style={{ margin: '0 auto 12px' }} />
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Your basket is empty</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {cart.items.map((item, i) => (
                <CartItemCard key={`${item.name}-${i}`} item={item} index={i}
                  onQuantityChange={handleQuantityChange} onRemove={handleRemove} onSwap={handleSwap} />
              ))}
            </div>
          )}
        </div>

        {/* Order Summary — appears below items on mobile, side on desktop via CSS */}
        <div className="order-summary-col">
          <div style={{ padding: '22px', borderRadius: 14, background: 'var(--bg-card)', border: '1px solid var(--border)', position: 'sticky', top: 72 }}>
            <h3 style={{ fontWeight: 700, fontSize: 16, marginBottom: 18, letterSpacing: '-0.2px' }}>Order Summary</h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
              {[
                { label: `Subtotal (${cart.items.length} items)`, value: formatCurrency(subtotal) },
                { label: 'Delivery', value: deliveryFee === 0 ? 'FREE' : formatCurrency(deliveryFee), green: deliveryFee === 0 },
              ].map(r => (
                <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-soft)' }}>
                  <span>{r.label}</span>
                  <span style={{ fontWeight: 500, color: r.green ? '#22c55e' : 'var(--text)' }}>{r.value}</span>
                </div>
              ))}
              {deliveryFee === 0 && <p style={{ fontSize: 11, color: '#22c55e' }}>🎉 Free delivery on orders above ₹499</p>}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10, display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 16 }}>
                <span>Total</span><span>{formatCurrency(total)}</span>
              </div>
            </div>

            <button onClick={handleCheckout} disabled={checkingOut || cart.items.length === 0} style={{
              width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              padding: '14px', borderRadius: 10, border: 'none',
              background: checkingOut || cart.items.length === 0 ? 'var(--bg-hover)' : '#f59e0b',
              color: checkingOut || cart.items.length === 0 ? 'var(--text-muted)' : '#000',
              fontSize: 14, fontWeight: 700, cursor: checkingOut || cart.items.length === 0 ? 'not-allowed' : 'pointer',
              fontFamily: 'inherit', transition: 'all 0.2s',
            }}>
              {checkingOut
                ? <><div style={{ width: 16, height: 16, borderRadius: '50%', border: '2px solid #0003', borderTopColor: '#000', animation: 'spin 0.7s linear infinite' }} /> Processing…</>
                : <><ChevronRight size={16} />{user ? 'Place Order' : 'Login & Order'}</>}
            </button>

            {!user && <p style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', marginTop: 8 }}>Demo login automatically</p>}

            <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border-soft)', textAlign: 'center' }}>
              <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>⚡ Express delivery · 2 hours</p>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>📍 Bangalore · COD available</p>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media (min-width: 640px) {
          .basket-grid { grid-template-columns: 1fr 300px !important; }
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
