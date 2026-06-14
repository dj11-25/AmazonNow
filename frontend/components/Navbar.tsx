'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Zap, ShoppingCart, Package, Clock, Home, LogIn, LogOut, User } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

export default function Navbar() {
  const pathname = usePathname();
  const { user, logout, demoLogin, loading } = useAuth();

  const links = [
    { href: '/',         label: 'Home',    icon: Home },
    { href: '/basket',   label: 'Cart',    icon: ShoppingCart },
    { href: '/orders',   label: 'Orders',  icon: Package },
    { href: '/history',  label: 'History', icon: Clock },
  ];

  return (
    <nav style={{
      position: 'sticky', top: 0, zIndex: 50,
      background: 'rgba(9,9,11,0.85)',
      backdropFilter: 'blur(16px)',
      borderBottom: '1px solid var(--border)',
    }}>
      <div style={{
        maxWidth: 1000, margin: '0 auto',
        padding: '0 24px', height: 56,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
      }}>

        {/* Logo */}
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none', flexShrink: 0 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 8,
            background: 'linear-gradient(135deg,#f59e0b,#f97316)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Zap size={14} color="#000" strokeWidth={3} />
          </div>
          <span style={{ fontWeight: 700, fontSize: 16, color: '#f59e0b', letterSpacing: '-0.3px' }}>
            IntentCart
          </span>
        </Link>

        {/* Nav links */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {links.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link key={href} href={href} style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '6px 12px', borderRadius: 8, textDecoration: 'none',
                fontSize: 13, fontWeight: active ? 600 : 400,
                color: active ? '#f59e0b' : 'var(--text-soft)',
                background: active ? 'rgba(245,158,11,0.1)' : 'transparent',
                transition: 'all 0.15s',
              }}>
                <Icon size={14} />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}
        </div>

        {/* Auth */}
        {!loading && (
          user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 6,
                fontSize: 13, color: 'var(--text-soft)',
              }}>
                <div style={{
                  width: 26, height: 26, borderRadius: '50%',
                  background: 'var(--accent-low)', border: '1px solid var(--accent-ring)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <User size={12} color="#f59e0b" />
                </div>
                <span className="hidden sm:inline" style={{ fontWeight: 500 }}>
                  {user.name.split(' ')[0]}
                </span>
              </div>
              <button onClick={logout} style={{
                display: 'flex', alignItems: 'center', gap: 5,
                padding: '5px 10px', borderRadius: 7,
                border: '1px solid var(--border)', background: 'transparent',
                color: 'var(--text-muted)', fontSize: 12, cursor: 'pointer',
                transition: 'all 0.15s',
              }}>
                <LogOut size={12} />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          ) : (
            <button onClick={() => demoLogin()} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 14px', borderRadius: 8,
              background: '#f59e0b', color: '#000',
              fontSize: 13, fontWeight: 600, cursor: 'pointer',
              border: 'none', transition: 'all 0.15s',
            }}>
              <LogIn size={13} />
              Demo Login
            </button>
          )
        )}
      </div>
    </nav>
  );
}
