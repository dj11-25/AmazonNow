'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Package, Clock, CheckCircle, Truck, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { ordersApi } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency, formatDate } from '@/lib/utils';

interface OrderItem { name: string; brand?: string; price: number; quantity: number; unit?: string; image?: string }
interface Order { _id: string; orderId: string; orderStatus: string; totalAmount: number; subtotal: number; deliveryFee: number; items: OrderItem[]; createdAt: string; estimatedDelivery: string; intentSummary?: string; source: string }

const statusCfg: Record<string, { icon: React.ElementType; color: string; bg: string; label: string }> = {
  placed:    { icon: Clock,         color: '#60a5fa', bg: 'rgba(96,165,250,0.1)',  label: 'Order Placed' },
  confirmed: { icon: CheckCircle,   color: '#60a5fa', bg: 'rgba(96,165,250,0.1)',  label: 'Confirmed' },
  packed:    { icon: Package,       color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', label: 'Packed' },
  shipped:   { icon: Truck,         color: '#f97316', bg: 'rgba(249,115,22,0.1)', label: 'Shipped' },
  delivered: { icon: CheckCircle,   color: '#22c55e', bg: 'rgba(34,197,94,0.1)',  label: 'Delivered' },
  cancelled: { icon: AlertCircle,   color: '#ef4444', bg: 'rgba(239,68,68,0.1)',  label: 'Cancelled' },
};

function OrderCard({ order }: { order: Order }) {
  const [open, setOpen] = useState(false);
  const cfg = statusCfg[order.orderStatus] || statusCfg.placed;
  const StatusIcon = cfg.icon;

  return (
    <div style={{ borderRadius: 14, background: 'var(--bg-card)', border: '1px solid var(--border)', overflow: 'hidden' }}>
      {/* Top bar */}
      <div style={{ padding: '16px 18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
          <div>
            <p style={{ fontFamily: 'monospace', fontSize: 12, color: '#f59e0b', fontWeight: 700, marginBottom: 2 }}>{order.orderId}</p>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{formatDate(order.createdAt)} · {order.items.length} items</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 99, background: cfg.bg }}>
            <StatusIcon size={11} color={cfg.color} />
            <span style={{ fontSize: 11, fontWeight: 700, color: cfg.color }}>{cfg.label}</span>
          </div>
        </div>

        {/* Thumbnails */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
          {order.items.slice(0, 5).map((item, i) => (
            <div key={i} style={{ width: 42, height: 42, borderRadius: 8, background: 'var(--bg-hover)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {item.image ? <img src={item.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ fontSize: 16 }}>📦</span>}
            </div>
          ))}
          {order.items.length > 5 && (
            <div style={{ width: 42, height: 42, borderRadius: 8, background: 'var(--bg-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
              +{order.items.length - 5}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 800, fontSize: 17, letterSpacing: '-0.3px' }}>{formatCurrency(order.totalAmount)}</span>
          <button onClick={() => setOpen(!open)} style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'none', border: '1px solid var(--border)', borderRadius: 7, padding: '5px 10px', cursor: 'pointer', fontSize: 12, color: 'var(--text-muted)', fontFamily: 'inherit' }}>
            {open ? 'Less' : 'Details'}{open ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
          </button>
        </div>
      </div>

      {/* Expanded */}
      {open && (
        <div style={{ borderTop: '1px solid var(--border-soft)', padding: '16px 18px', background: 'rgba(255,255,255,0.01)' }}>
          {order.intentSummary && <p style={{ fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic', marginBottom: 12 }}>"{order.intentSummary}"</p>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
            {order.items.map((item, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: 'var(--text-soft)', flex: 1, marginRight: 8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</span>
                <span style={{ color: 'var(--text-muted)', marginRight: 10, flexShrink: 0 }}>×{item.quantity}</span>
                <span style={{ fontWeight: 600, flexShrink: 0 }}>{formatCurrency(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>
          <div style={{ borderTop: '1px solid var(--border-soft)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {[
              { l: 'Subtotal', v: formatCurrency(order.subtotal) },
              { l: 'Delivery', v: order.deliveryFee === 0 ? 'FREE' : formatCurrency(order.deliveryFee), green: order.deliveryFee === 0 },
              { l: 'Total', v: formatCurrency(order.totalAmount), bold: true },
            ].map(r => (
              <div key={r.l} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: 'var(--text-muted)' }}>{r.l}</span>
                <span style={{ fontWeight: r.bold ? 700 : 500, color: r.green ? '#22c55e' : r.bold ? 'var(--text)' : 'var(--text-soft)' }}>{r.v}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  const { user, demoLogin, loading: authLoading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && user) ordersApi.list().then(r => { setOrders(r.data.orders || []); setLoading(false); }).catch(() => setLoading(false));
    else if (!authLoading && !user) setLoading(false);
  }, [user, authLoading]);

  if (!authLoading && !user) return (
    <div style={{ minHeight: '65vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 40, textAlign: 'center' }}>
      <Package size={44} color="var(--text-muted)" />
      <h2 style={{ fontSize: 20, fontWeight: 800 }}>Your Orders</h2>
      <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Login to view your order history</p>
      <button onClick={() => demoLogin()} style={{ padding: '11px 28px', borderRadius: 10, background: '#f59e0b', color: '#000', border: 'none', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
        Demo Login
      </button>
    </div>
  );

  return (
    <div style={{ maxWidth: 640, margin: '0 auto', padding: '40px 20px 80px' }}>
      <div style={{ marginBottom: 28, textAlign: 'center' }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.5px', marginBottom: 4 }}>Your Orders</h1>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>All past and current orders</p>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 130 }} />)}
        </div>
      ) : orders.length === 0 ? (
        <div style={{ padding: '60px 20px', textAlign: 'center', background: 'var(--bg-card)', borderRadius: 14, border: '1px solid var(--border)' }}>
          <Package size={36} color="var(--text-muted)" style={{ margin: '0 auto 12px' }} />
          <p style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>No orders yet</p>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>Start by describing what you need</p>
          <button onClick={() => router.push('/')} style={{ padding: '10px 24px', borderRadius: 10, background: '#f59e0b', color: '#000', border: 'none', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
            Start Shopping
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {orders.map(o => <OrderCard key={o._id} order={o} />)}
        </div>
      )}
    </div>
  );
}
