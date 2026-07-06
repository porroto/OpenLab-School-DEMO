import React, { useEffect, useState } from "react";
import { getAdminStats, getAdminAudit } from "@/lib/api";
import { BadgeIcon } from "./BadgeIcon";
import {
  Users, GraduationCap, ShieldCheck, TrendingUp, Sparkles, CheckCircle2,
  Loader2, Activity, Layers, Award,
} from "lucide-react";

const fmtDateTime = (iso) => {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium", timeStyle: "short",
    });
  } catch { return ""; }
};

const StatCard = ({ Icon, label, value, sub, accent = "text-slate-900" }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-5">
    <div className="flex items-center justify-between">
      <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">
        {label}
      </div>
      <div className="w-8 h-8 rounded-lg bg-slate-900 text-white inline-flex items-center justify-center">
        <Icon className="w-4 h-4" />
      </div>
    </div>
    <div className={`mt-3 font-display font-bold text-3xl ${accent}`}>{value}</div>
    {sub && <div className="mt-1 text-xs text-slate-500">{sub}</div>}
  </div>
);

const BarRow = ({ label, count, max, color = "#2563EB" }) => {
  const pct = max > 0 ? Math.round((count / max) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-700">{label}</span>
        <span className="font-mono-tag text-xs text-slate-500">{count}</span>
      </div>
      <div className="mt-1.5 h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
};

export default function AdminView() {
  const [stats, setStats] = useState(null);
  const [audit, setAudit] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getAdminStats(), getAdminAudit()])
      .then(([s, a]) => { setStats(s); setAudit(a); })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !stats) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-16 text-center text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin mx-auto" />
        <div className="mt-3 text-sm">Loading school impact metrics…</div>
      </div>
    );
  }

  const catMax = Math.max(1, ...stats.by_category.map((c) => c.count));
  const lvlMax = Math.max(1, ...stats.by_level.map((c) => c.count));
  const catPalette = ["#2563EB", "#0A192F", "#10B981", "#F59E0B", "#E11D48", "#38BDF8"];

  return (
    <div data-testid="admin-view" className="space-y-8">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 flex items-start justify-between gap-6 flex-wrap">
        <div>
          <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">
            Signed in as Admin (demo)
          </div>
          <div className="mt-1 font-display font-semibold text-2xl text-slate-900">
            OpenLab · School Impact
          </div>
          <div className="mt-1 text-sm text-slate-600">
            Live view of badge activity, portfolio adoption, and verification records.
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-100 px-3 py-2 text-sm text-emerald-700">
          <Sparkles className="w-4 h-4" />
          {stats.verified_badges} of {stats.total_badges} badges verified on-chain
        </div>
      </div>

      {/* Impact metrics grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          Icon={Award}
          label="Badges issued"
          value={stats.total_badges}
          sub="Verified learning credentials"
        />
        <StatCard
          Icon={Users}
          label="Portfolio adoption"
          value={`${stats.adoption_rate}%`}
          sub={`${stats.students_with_portfolios} of ${stats.total_students} students active`}
          accent="text-blue-600"
        />
        <StatCard
          Icon={GraduationCap}
          label="Active teachers"
          value={stats.active_teachers}
          sub="Issuing verified badges"
        />
        <StatCard
          Icon={Layers}
          label="Badge templates"
          value={stats.total_templates}
          sub="Available across categories"
        />
      </div>

      {/* Breakdown grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Category & level */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2 text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">
              <TrendingUp className="w-3.5 h-3.5" /> By category
            </div>
            {stats.by_category.length === 0 ? (
              <div className="mt-4 text-sm text-slate-500">No badges issued yet.</div>
            ) : (
              <div className="mt-4 space-y-4">
                {stats.by_category.map((c, i) => (
                  <BarRow
                    key={c.label}
                    label={c.label}
                    count={c.count}
                    max={catMax}
                    color={catPalette[i % catPalette.length]}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2 text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">
              <Activity className="w-3.5 h-3.5" /> By level
            </div>
            {stats.by_level.length === 0 ? (
              <div className="mt-4 text-sm text-slate-500">No badges issued yet.</div>
            ) : (
              <div className="mt-4 space-y-4">
                {stats.by_level.map((c) => (
                  <BarRow
                    key={c.label}
                    label={c.label}
                    count={c.count}
                    max={lvlMax}
                    color="#0A192F"
                  />
                ))}
              </div>
            )}
          </div>

          {/* Teacher adoption */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2 text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">
              <GraduationCap className="w-3.5 h-3.5" /> Teacher adoption
            </div>
            {stats.teacher_adoption.length === 0 ? (
              <div className="mt-4 text-sm text-slate-500">No teachers have issued yet.</div>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100" data-testid="teacher-adoption-list">
                {stats.teacher_adoption.map((t) => (
                  <li key={t.teacher} className="flex items-center justify-between py-2.5">
                    <span className="text-sm text-slate-800">{t.teacher}</span>
                    <span className="text-xs font-mono-tag text-slate-500">
                      {t.count} badges
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Verification records / activity feed */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">
                  Verification records
                </div>
                <div className="mt-0.5 font-display font-semibold text-slate-900">
                  Recent badge activity
                </div>
              </div>
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
            </div>
            {stats.recent_activity.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No verification records yet. Ask a teacher to issue a badge.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100" data-testid="verification-records">
                {stats.recent_activity.map((r) => (
                  <li key={r.id} className="p-4 flex items-start gap-3">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: r.color }}
                    >
                      <BadgeIcon name={r.icon} className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display font-semibold text-slate-900 truncate">
                          {r.template_name}
                        </span>
                        <span className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">
                          {r.category} · {r.level}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        Issued to <strong className="text-slate-900">{r.student_name}</strong> by {r.teacher_name} · {fmtDateTime(r.issued_at)}
                      </div>
                      <div className="mt-1.5 flex items-center gap-3">
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                          <CheckCircle2 className="w-3 h-3" /> Verified
                        </span>
                        <span className="font-mono-tag text-[11px] text-slate-500 truncate">
                          {r.tx_hash}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Compliance audit widget */}
      {audit && (
        <div
          data-testid="admin-audit"
          className="rounded-2xl border border-slate-200 bg-white p-5 flex items-start justify-between gap-6 flex-wrap"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-slate-900 text-white inline-flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">
                Compliance audit log
              </div>
              <div className="font-display font-semibold text-slate-900">
                {audit.ai_draft_count} AI draft{audit.ai_draft_count === 1 ? "" : "s"} ·{" "}
                {audit.family_request_count} family request{audit.family_request_count === 1 ? "" : "s"}
              </div>
              <div className="text-xs text-slate-600 mt-0.5 max-w-xl">
                Every AI draft is logged with prompt, model, and timestamp. Teachers always approve
                before publishing — schools can audit any interaction.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
