import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getPublicBadge } from "@/lib/api";
import { BadgeIcon } from "@/components/BadgeIcon";
import { Button } from "@/components/ui/button";
import {
  ShieldCheck, Sparkles, Lock, Share2, ArrowRight, CheckCircle2, Loader2,
} from "lucide-react";
import { toast } from "sonner";

const fmtDate = (iso) => {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric", month: "long", day: "numeric",
    });
  } catch { return ""; }
};

export default function PublicBadge() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Verified Learning Badge · OpenLab";
    getPublicBadge(id)
      .then(setData)
      .catch((e) => setError(e?.response?.status === 404 ? "not-found" : "error"))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  if (error === "not-found") {
    return (
      <Wrapper>
        <StateCard
          Icon={Sparkles}
          title="Badge not found"
          body="This verification link doesn't match any badge in OpenLab."
        />
      </Wrapper>
    );
  }

  if (data?.private) {
    return (
      <Wrapper>
        <StateCard
          Icon={Lock}
          title="This portfolio is private"
          body={data.reason || "The family has not enabled public sharing."}
        />
      </Wrapper>
    );
  }

  const b = data.badge;

  const copyLink = () => {
    navigator.clipboard?.writeText(window.location.href);
    toast.success("Verification link copied");
  };

  return (
    <div data-testid="public-badge-page" className="min-h-screen bg-slate-50">
      <TopBar />
      <main className="max-w-3xl mx-auto px-6 py-10">
        {/* Verified badge card */}
        <div className="relative rounded-3xl overflow-hidden shadow-badge border border-slate-200 bg-white">
          <div
            className="relative p-8 text-white"
            style={{ backgroundColor: b.color }}
          >
            <div className="absolute inset-0 mesh-glow opacity-30" />
            <div className="relative flex flex-col sm:flex-row items-start gap-6">
              <div className="w-20 h-20 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                <BadgeIcon name={b.icon} className="w-10 h-10" />
              </div>
              <div className="flex-1">
                <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-white/80">
                  {b.category} · {b.level}
                </div>
                <div className="font-display font-bold text-3xl md:text-4xl mt-1 leading-tight">
                  {b.template_name}
                </div>
                <div className="mt-2 text-white/90">
                  Awarded to <strong>{data.student_first_name}</strong> · {data.student_grade}
                </div>
                <div className="mt-3 inline-flex items-center gap-1.5 text-sm bg-white/15 border border-white/20 rounded-full px-3 py-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" /> Verified on-chain
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {b.note && (
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 text-slate-700 italic">
                &ldquo;{b.note}&rdquo;
              </div>
            )}
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <Field label="Issued by" value={b.teacher_name} />
              <Field label="Issued on" value={fmtDate(b.issued_at)} />
              <Field label="Verification record" value={b.tx_hash} mono />
              <Field label="Metadata record" value={b.ipfs_cid} mono />
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button
                data-testid="public-copy-btn"
                onClick={copyLink}
                className="rounded-full bg-slate-900 hover:bg-slate-800 text-white"
              >
                <Share2 className="w-4 h-4 mr-1.5" /> Copy verification link
              </Button>
              <Link to="/">
                <Button variant="outline" className="rounded-full border-slate-300">
                  Learn about OpenLab <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-2 text-sm text-slate-500 justify-center">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          Verified by <strong className="text-slate-800 ml-1">{data.issuer}</strong>
        </div>
      </main>
    </div>
  );
}

const Field = ({ label, value, mono }) => (
  <div>
    <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">{label}</div>
    <div className={`mt-1 text-slate-900 break-all ${mono ? "font-mono-tag text-xs" : ""}`}>
      {value}
    </div>
  </div>
);

const TopBar = () => (
  <header className="border-b border-slate-200 bg-white">
    <div className="max-w-3xl mx-auto flex items-center justify-between px-6 h-14">
      <Link to="/" data-testid="public-back-home" className="flex items-center gap-2">
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-900 text-white">
          <Sparkles className="w-3.5 h-3.5" />
        </span>
        <span className="font-display font-bold text-slate-900">OpenLab</span>
        <span className="text-xs text-slate-500 hidden sm:inline">· powered by S.A.T.</span>
      </Link>
      <span className="text-xs text-slate-500">Public badge</span>
    </div>
  </header>
);

const Wrapper = ({ children }) => (
  <div data-testid="public-badge-page" className="min-h-screen bg-slate-50">
    <TopBar />
    <main className="max-w-xl mx-auto px-6 py-16">{children}</main>
  </div>
);

const StateCard = ({ Icon, title, body }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
    <div className="w-14 h-14 rounded-2xl bg-slate-100 mx-auto flex items-center justify-center">
      <Icon className="w-6 h-6 text-slate-500" />
    </div>
    <div className="mt-4 font-display font-semibold text-xl text-slate-900">{title}</div>
    <div className="mt-1 text-sm text-slate-600 max-w-sm mx-auto">{body}</div>
    <Link to="/" className="inline-block mt-6">
      <Button variant="outline" className="rounded-full border-slate-300">
        Back to OpenLab <ArrowRight className="w-4 h-4 ml-1.5" />
      </Button>
    </Link>
  </div>
);
