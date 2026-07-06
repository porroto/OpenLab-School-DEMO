import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { getStudents, getBadges } from "@/lib/api";
import { BadgeIcon } from "./BadgeIcon";
import { BadgeCard } from "./BadgeCard";
import { CheckCircle2, Share2, ShieldCheck, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const initials = (name = "") =>
  name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();

const fmtDateTime = (iso) => {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium", timeStyle: "short",
    });
  } catch { return ""; }
};

export default function StudentView({ initialStudentId }) {
  const [students, setStudents] = useState([]);
  const [studentId, setStudentId] = useState(initialStudentId || null);
  const [badges, setBadges] = useState([]);
  const [selectedBadge, setSelectedBadge] = useState(null);

  useEffect(() => {
    getStudents().then((s) => {
      setStudents(s);
      if (!studentId && s[0]) setStudentId(s[0].id);
    });
  }, []);

  useEffect(() => {
    if (studentId) {
      getBadges(studentId).then(setBadges);
    }
  }, [studentId]);

  const student = useMemo(
    () => students.find((s) => s.id === studentId),
    [students, studentId]
  );

  if (!student) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
        Loading student wallet…
      </div>
    );
  }

  return (
    <div data-testid="student-view" className="space-y-8">
      {/* Profile hero */}
      <div className="relative overflow-hidden rounded-3xl bg-[#0A192F] text-white">
        <div className="absolute inset-0 mesh-glow opacity-60" />
        <div className="relative px-6 sm:px-10 py-10 grid md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-8 flex items-center gap-5">
            <div className="w-20 h-20 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center font-display font-bold text-3xl">
              {initials(student.name)}
            </div>
            <div>
              <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-sky-300">
                My OpenLab Portfolio
              </div>
              <div className="font-display font-bold text-3xl md:text-4xl mt-1">
                {student.name}
              </div>
              <div className="text-slate-300 text-sm mt-1">
                {student.grade} · {student.class_name}
              </div>
              <div className="mt-3 inline-flex items-center gap-2 rounded-md bg-white/10 border border-white/10 px-2.5 py-1 text-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-300" />
                Verified Learning Record
              </div>
            </div>
          </div>
          <div className="md:col-span-4 flex md:justify-end">
            <div className="grid grid-cols-2 gap-3 w-full max-w-xs">
              <div className="rounded-xl bg-white/5 border border-white/10 p-4">
                <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-300">
                  Badges
                </div>
                <div className="font-display font-bold text-3xl mt-1">{badges.length}</div>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-4">
                <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-300">
                  Verified
                </div>
                <div className="font-display font-bold text-3xl mt-1 text-emerald-300">
                  {badges.length}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Student picker (demo helper) */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="text-xs tracking-[0.2em] uppercase font-bold text-slate-500">
          Viewing as
        </div>
        <div className="flex gap-2 flex-wrap" data-testid="student-picker">
          {students.map((s) => (
            <button
              key={s.id}
              data-testid={`student-picker-${s.id}`}
              onClick={() => setStudentId(s.id)}
              className={`px-3 py-1.5 rounded-full text-sm border transition ${
                s.id === studentId
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
              }`}
            >
              {s.name.split(" ")[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Badge wallet */}
      <div>
        <div className="flex items-end justify-between mb-4">
          <div>
            <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">
              My OpenLab Portfolio
            </div>
            <div className="mt-1 font-display font-semibold text-xl text-slate-900">
              Verified learning achievements
            </div>
          </div>
        </div>

        {badges.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 mx-auto flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-slate-500" />
            </div>
            <div className="mt-4 font-display font-semibold text-lg text-slate-900">
              Portfolio is empty
            </div>
            <div className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
              Once a teacher issues a badge, it appears in this portfolio — verified and permanent.
            </div>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {badges.map((b, i) => (
              <div
                key={b.id}
                className="animate-in"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <BadgeCard badge={b} onClick={() => setSelectedBadge(b)} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Badge detail dialog */}
      <Dialog open={!!selectedBadge} onOpenChange={(o) => !o && setSelectedBadge(null)}>
        <DialogContent
          data-testid="badge-detail-dialog"
          className="max-w-lg p-0 overflow-hidden bg-white border-slate-200"
        >
          {selectedBadge && (
            <>
              <div
                className="relative p-6 text-white"
                style={{ backgroundColor: selectedBadge.color }}
              >
                <div className="absolute inset-0 mesh-glow opacity-30" />
                <div className="relative flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center">
                    <BadgeIcon name={selectedBadge.icon} className="w-8 h-8" />
                  </div>
                  <div>
                    <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-white/80">
                      {selectedBadge.category} · {selectedBadge.level}
                    </div>
                    <DialogHeader className="p-0">
                      <DialogTitle className="font-display font-bold text-2xl text-white">
                        {selectedBadge.template_name}
                      </DialogTitle>
                    </DialogHeader>
                    <DialogDescription className="sr-only">
                      Verified {selectedBadge.category} badge issued by {selectedBadge.teacher_name}.
                    </DialogDescription>
                    <div className="text-sm text-white/80 mt-1 inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Verified on-chain
                    </div>
                  </div>
                </div>
              </div>
              <div className="p-6 space-y-4">
                {selectedBadge.note && (
                  <div className="rounded-lg bg-slate-50 border border-slate-100 p-3 text-sm text-slate-700">
                    “{selectedBadge.note}”
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">Issued by</div>
                    <div className="mt-1 text-slate-900">{selectedBadge.teacher_name}</div>
                  </div>
                  <div>
                    <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">Issued on</div>
                    <div className="mt-1 text-slate-900">{fmtDateTime(selectedBadge.issued_at)}</div>
                  </div>
                  <div className="col-span-2">
                    <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">Verification record</div>
                    <div className="mt-1 font-mono-tag text-xs text-slate-700 break-all">
                      {selectedBadge.tx_hash}
                    </div>
                  </div>
                  <div className="col-span-2">
                    <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">Metadata record</div>
                    <div className="mt-1 font-mono-tag text-xs text-slate-700 break-all">
                      {selectedBadge.ipfs_cid}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <Button
                    data-testid="badge-share-btn"
                    variant="outline"
                    className="flex-1 rounded-full border-slate-300"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `${window.location.origin}/badges/${selectedBadge.id}`
                      );
                      toast.success("Public verification link copied");
                    }}
                  >
                    <Share2 className="w-4 h-4 mr-1.5" /> Copy share link
                  </Button>
                  <Button
                    data-testid="badge-close-btn"
                    className="flex-1 rounded-full bg-slate-900 hover:bg-slate-800"
                    onClick={() => setSelectedBadge(null)}
                  >
                    <X className="w-4 h-4 mr-1.5" /> Close
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
