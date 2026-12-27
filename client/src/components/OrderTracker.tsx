import React from 'react';
import {
  ClipboardList,
  ThumbsUp,
  Cog,
  Package,
  Truck,
  Bike,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

export const ORDER_STAGES = [
  'Order Received',
  'Order Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
] as const;

const STAGE_ICONS = [ClipboardList, ThumbsUp, Cog, Package, Truck, Bike, CheckCircle2];

export function normalizeOrderStatus(status: string): string {
  if (status === 'Pending') return 'Order Received';
  if (status === 'Accepted') return 'Order Confirmed';
  return status;
}

export default function OrderTracker({ status }: { status: string }) {
  if (status === 'Cancelled') {
    return (
      <div className="my-3 flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
        <XCircle className="h-4 w-4" /> This order was cancelled and stock has been restored.
      </div>
    );
  }
  const normalized = normalizeOrderStatus(status);
  const idx = Math.max(0, ORDER_STAGES.indexOf(normalized as any));
  const fillPct = (idx / (ORDER_STAGES.length - 1)) * 100;

  return (
    <div className="my-4 overflow-x-auto px-1 pb-1">
      <div className="relative flex min-w-[460px] items-start justify-between">
        <div className="absolute left-4 right-4 top-3.5 h-1 rounded-full bg-slate-200" />
        <div
          className="absolute left-4 top-3.5 h-1 rounded-full bg-sage transition-all duration-500"
          style={{ width: `calc(${fillPct}% - ${fillPct > 0 ? 14 : 0}px)` }}
        />
        {ORDER_STAGES.map((stage, i) => {
          const Icon = STAGE_ICONS[i];
          const done = i < idx;
          const current = i === idx;
          return (
            <div key={stage} className="relative z-10 flex flex-1 flex-col items-center">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-white transition ${
                  done
                    ? 'bg-sage text-forest'
                    : current
                    ? 'step-pulse bg-harvest text-white'
                    : 'bg-slate-200 text-slate-400'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <span
                className={`mt-1.5 max-w-[66px] text-center text-[10px] font-semibold leading-tight ${
                  current ? 'text-forest' : done ? 'text-pine' : 'text-slate-400'
                }`}
              >
                {stage}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
