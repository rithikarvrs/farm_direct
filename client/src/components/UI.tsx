import React from 'react';
import { Navigate } from 'react-router-dom';
import { Loader2, Sprout } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';

export function Spinner({ text = 'Loading…' }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-16 text-pine">
      <Loader2 className="h-8 w-8 animate-spin" />
      <span className="text-sm font-medium">{text}</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-pine/25 bg-white/70 px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-mint text-forest">
        <Sprout className="h-6 w-6" />
      </div>
      <h3 className="font-display text-lg font-bold text-forest">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  let cls = 'bg-slate-100 text-slate-700';
  if (['delivered', 'confirmed', 'completed', 'accepted', 'approved', 'resolved'].includes(s))
    cls = 'bg-emerald-100 text-emerald-800';
  else if (['pending', 'open', 'packed', 'shipped', 'out for delivery', 'reviewed'].includes(s))
    cls = 'bg-amber-100 text-amber-800';
  else if (['cancelled', 'rejected', 'suspended'].includes(s))
    cls = 'bg-rose-100 text-rose-800';
  return <span className={`badge ${cls}`}>{status}</span>;
}

export function ProtectedRoute({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles?: UserRole[];
}) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner text="Checking session…" />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}
