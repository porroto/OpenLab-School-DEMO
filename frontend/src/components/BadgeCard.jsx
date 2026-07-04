import React from "react";
import { BadgeIcon } from "./BadgeIcon";
import { CheckCircle2 } from "lucide-react";

const fmtDate = (iso) => {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric", month: "short", day: "numeric",
    });
  } catch { return ""; }
};

export const BadgeCard = ({ badge, onClick }) => {
  return (
    <button
      data-testid={`badge-card-${badge.id}`}
      onClick={onClick}
      className="group relative text-left w-full rounded-2xl border border-slate-200 bg-white p-5 hover:border-blue-500 hover:shadow-badge transition-all duration-300"
    >
      <div className="flex items-start gap-4">
        <div
          className="relative flex items-center justify-center w-14 h-14 rounded-xl text-white shrink-0"
          style={{ backgroundColor: badge.color }}
        >
          <BadgeIcon name={badge.icon} className="w-7 h-7" />
          <span className="absolute -bottom-1 -right-1 rounded-full bg-emerald-500 border-2 border-white p-0.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-white" />
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">
            {badge.category} · {badge.level}
          </div>
          <div className="font-display font-semibold text-slate-900 text-lg mt-0.5 truncate">
            {badge.template_name}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Issued by {badge.teacher_name} · {fmtDate(badge.issued_at)}
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse-slow" />
          Verified on-chain
        </span>
        <span className="font-mono-tag text-[11px] text-slate-500">{badge.tx_hash}</span>
      </div>
    </button>
  );
};

export default BadgeCard;
