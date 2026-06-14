import { Suspense } from 'react';

export default function BasketLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-[#8a9199]">Loading basket…</div>}>{children}</Suspense>;
}
