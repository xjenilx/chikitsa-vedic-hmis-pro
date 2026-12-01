import React from 'react';
import { Loader2, Inbox } from 'lucide-react';

export const Spinner: React.FC<{ className?: string; label?: string }> = ({ className = 'h-6 w-6', label }) => (
  <div className="flex items-center justify-center gap-3 text-slate-400">
    <Loader2 className={`${className} animate-spin`} />
    {label && <span className="text-sm font-bold uppercase tracking-widest">{label}</span>}
  </div>
);

export const PageLoader: React.FC = () => (
  <div className="flex items-center justify-center py-32">
    <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
  </div>
);

export const Skeleton: React.FC<{ className?: string }> = ({ className = 'h-6 w-full' }) => (
  <div className={`bg-slate-100 rounded-2xl animate-pulse ${className}`} />
);

export const CardSkeleton: React.FC = () => (
  <div className="bg-white p-8 rounded-[4rem] border border-slate-100 shadow-sm space-y-4">
    <Skeleton className="h-4 w-1/3" />
    <Skeleton className="h-8 w-2/3" />
    <div className="flex gap-4 pt-4">
      <Skeleton className="h-12 w-12 rounded-2xl" />
      <Skeleton className="h-12 flex-1" />
    </div>
  </div>
);

interface EmptyStateProps {
  icon?: React.ElementType;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = Inbox,
  title,
  description,
  action,
}) => (
  <div className="flex flex-col items-center justify-center text-center py-20 px-8 bg-white rounded-[4rem] border border-dashed border-slate-200">
    <div className="h-16 w-16 rounded-[2rem] bg-slate-50 text-slate-300 flex items-center justify-center mb-6">
      <Icon className="h-8 w-8" />
    </div>
    <h3 className="text-2xl font-black text-slate-900 tracking-tighter uppercase mb-2">{title}</h3>
    {description && <p className="text-slate-500 font-medium max-w-md mb-8">{description}</p>}
    {action && (
      <button
        onClick={action.onClick}
        className="px-8 py-4 rounded-2xl bg-slate-900 text-white font-black uppercase text-xs tracking-widest hover:bg-blue-600 transition-all shadow-xl"
      >
        {action.label}
      </button>
    )}
  </div>
);
