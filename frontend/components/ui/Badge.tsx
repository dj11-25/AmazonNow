import { cn } from '@/lib/utils';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info';
  className?: string;
}

const variants = {
  default: 'bg-[#232627] text-[#ccc] border border-[#3a3f42]',
  success: 'bg-green-900/30 text-green-400 border border-green-800/50',
  warning: 'bg-yellow-900/30 text-yellow-400 border border-yellow-800/50',
  error: 'bg-red-900/30 text-red-400 border border-red-800/50',
  info: 'bg-blue-900/30 text-blue-400 border border-blue-800/50',
};

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  return (
    <span className={cn('inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium', variants[variant], className)}>
      {children}
    </span>
  );
}
