'use client';

export default function AITypingIndicator({ message = 'AI is thinking…' }: { message?: string }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '14px 18px', borderRadius: 12,
      background: 'rgba(245,158,11,0.06)',
      border: '1px solid rgba(245,158,11,0.18)',
    }}>
      <div style={{
        width: 32, height: 32, borderRadius: '50%',
        background: 'linear-gradient(135deg,#f59e0b,#f97316)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 14, flexShrink: 0,
      }}>✦</div>
      <span style={{ fontSize: 13, color: 'var(--text-soft)', fontWeight: 500 }}>{message}</span>
      <div style={{ display: 'flex', gap: 4, marginLeft: 'auto' }}>
        {[0,1,2].map(i => (
          <div key={i} className={`dot-${i+1}`} style={{
            width: 6, height: 6, borderRadius: '50%', background: '#f59e0b',
          }} />
        ))}
      </div>
    </div>
  );
}
