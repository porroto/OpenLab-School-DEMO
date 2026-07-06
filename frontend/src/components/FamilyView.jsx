import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  getStudents, getFamilyOverview, listFamilyRequests, createFamilyRequest, updateConsent,
} from "@/lib/api";
import { BadgeIcon } from "./BadgeIcon";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  Sparkles, Heart, MessageSquare, Loader2, CheckCircle2, Send, GraduationCap, TrendingUp,
  Lock,
} from "lucide-react";

const initials = (name = "") =>
  name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();

const fmtDate = (iso) => {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric", month: "short", day: "numeric",
    });
  } catch { return ""; }
};

export default function FamilyView() {
  const [students, setStudents] = useState([]);
  const [studentId, setStudentId] = useState(null);
  const [overview, setOverview] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [requestType, setRequestType] = useState("");
  const [area, setArea] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getStudents().then((s) => {
      setStudents(s);
      if (!studentId && s[0]) setStudentId(s[0].id);
    });
  }, []);

  const load = async (sid) => {
    setLoading(true);
    try {
      const [ov, reqs] = await Promise.all([
        getFamilyOverview(sid),
        listFamilyRequests({ student_id: sid }),
      ]);
      setOverview(ov);
      setRequests(reqs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (studentId) load(studentId);
  }, [studentId]);

  const student = overview?.student;
  const growth = overview?.growth;
  const recent = overview?.recent_badges || [];

  const toggleConsent = async () => {
    const next = !student.share_consent;
    try {
      await updateConsent(student.id, next);
      toast.success(next ? "Public sharing enabled" : "Public sharing turned off");
      load(student.id);
    } catch {
      toast.error("Could not update consent");
    }
  };

  const openModal = () => {
    setRequestType(overview?.request_types?.[0] || "");
    setArea("");
    setNote("");
    setModalOpen(true);
  };

  const submitRequest = async () => {
    if (!requestType) return;
    setSubmitting(true);
    try {
      await createFamilyRequest({
        student_id: studentId,
        request_type: requestType,
        area,
        note,
      });
      toast.success("Guidance request sent", {
        description: "Ms. Chen will respond soon.",
      });
      setModalOpen(false);
      const reqs = await listFamilyRequests({ student_id: studentId });
      setRequests(reqs);
    } catch {
      toast.error("Could not send request");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !overview) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-16 text-center text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin mx-auto" />
        <div className="mt-3 text-sm">Loading your child&apos;s portfolio…</div>
      </div>
    );
  }

  return (
    <div data-testid="family-view" className="space-y-8">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 flex items-start justify-between gap-6 flex-wrap">
        <div>
          <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">
            Signed in as Family (demo)
          </div>
          <div className="mt-1 font-display font-semibold text-2xl text-slate-900">
            My child&apos;s OpenLab Portfolio
          </div>
          <div className="mt-1 text-sm text-slate-600">
            A warm growth window — not a report card. Celebrate progress, ask for guidance.
          </div>
        </div>
        <div className="flex gap-2 flex-wrap" data-testid="family-child-picker">
          {students.map((s) => (
            <button
              key={s.id}
              data-testid={`family-child-${s.id}`}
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

      {/* Privacy consent */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-slate-900 text-white inline-flex items-center justify-center shrink-0">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <div className="font-display font-semibold text-slate-900">
              Public badge sharing
            </div>
            <div className="text-sm text-slate-600 mt-0.5 max-w-xl">
              When on, family & teachers can share a public verification link for each badge
              (only first name is shown). Off by default — your child&apos;s portfolio stays private.
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">
            {student.share_consent ? "Sharing on" : "Private"}
          </span>
          <Switch
            data-testid="consent-toggle"
            checked={!!student.share_consent}
            onCheckedChange={toggleConsent}
          />
        </div>
      </div>

      {/* Growth story hero */}
      <div className="rounded-3xl bg-gradient-to-br from-blue-50 via-white to-emerald-50 border border-slate-200 p-6 sm:p-8">
        <div className="flex items-start gap-5 flex-wrap">
          <div className="w-16 h-16 rounded-2xl bg-slate-900 text-white flex items-center justify-center font-display font-bold text-2xl shrink-0">
            {initials(student.name)}
          </div>
          <div className="flex-1 min-w-[240px]">
            <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">
              Growth story
            </div>
            <div className="mt-1 font-display font-bold text-2xl md:text-3xl text-slate-900">
              {student.name}
            </div>
            <div className="mt-2 text-lg text-slate-700 leading-relaxed">
              {growth.summary}
            </div>
            {growth.strengths.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {growth.strengths.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 bg-blue-100 px-2.5 py-1 rounded-full"
                  >
                    <TrendingUp className="w-3 h-3" /> {s}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-4 rounded-xl bg-white border border-slate-200 p-4">
              <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Suggested next step
              </div>
              <div className="mt-1 text-sm text-slate-800 leading-relaxed">
                {growth.suggested_next}
              </div>
            </div>
          </div>
          <Button
            data-testid="request-guidance-btn"
            onClick={openModal}
            className="bg-slate-900 hover:bg-slate-800 text-white rounded-full"
          >
            <MessageSquare className="w-4 h-4 mr-1.5" /> Request teacher guidance
          </Button>
        </div>
      </div>

      {/* Recent badges */}
      <div>
        <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">
          Recent badges
        </div>
        <div className="mt-1 font-display font-semibold text-xl text-slate-900">
          What your child recently earned
        </div>
        {recent.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            <Heart className="w-6 h-6 text-rose-400 mx-auto" />
            <div className="mt-2">No badges yet — your child is just getting started.</div>
          </div>
        ) : (
          <ul className="mt-4 space-y-3" data-testid="family-recent-badges">
            {recent.map((b) => (
              <li
                key={b.id}
                className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div
                  className="w-11 h-11 rounded-lg flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: b.color }}
                >
                  <BadgeIcon name={b.icon} className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-display font-semibold text-slate-900">
                    {b.template_name}
                  </div>
                  <div className="text-sm text-slate-600 mt-0.5">
                    This means <strong>{student.name.split(" ")[0]}</strong> was recognized for
                    {" "}{b.category === "Onboarding" ? "starting their OpenLab learning portfolio." :
                          b.category === "STEM" ? "hands-on STEM project work." :
                          b.category === "Digital Literacy" ? "safe and thoughtful use of digital tools." :
                          "collaboration and community learning."}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Issued by {b.teacher_name} · {fmtDate(b.issued_at)}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md shrink-0">
                  <CheckCircle2 className="w-3 h-3" /> Verified
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Family Learning Requests history */}
      {requests.length > 0 && (
        <div>
          <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">
            Your guidance requests
          </div>
          <div className="mt-1 font-display font-semibold text-xl text-slate-900">
            Conversations with the teacher
          </div>
          <ul className="mt-4 space-y-3" data-testid="family-request-history">
            {requests.map((r) => (
              <li key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="font-medium text-slate-900">{r.request_type}</div>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded ${
                      r.status === "responded"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {r.status === "responded" ? "Teacher responded" : "Awaiting teacher"}
                  </span>
                </div>
                {r.note && <div className="text-sm text-slate-600 mt-1">&ldquo;{r.note}&rdquo;</div>}
                {r.status === "responded" && (
                  <div className="mt-3 rounded-lg bg-blue-50/70 border border-blue-100 p-3 text-sm">
                    <div className="flex items-center gap-1.5 text-[10px] tracking-[0.2em] uppercase font-bold text-blue-700">
                      <GraduationCap className="w-3 h-3" /> {r.teacher_name} · {r.response_type}
                    </div>
                    {r.response_note && (
                      <div className="mt-1 text-slate-800">{r.response_note}</div>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Request modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent data-testid="family-request-dialog" className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">Request teacher guidance</DialogTitle>
            <DialogDescription>
              Ask constructive, growth-focused questions. Ms. Chen will respond with a recommendation.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <label className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500 mb-2 block">
                Request type
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {overview.request_types.map((t) => (
                  <button
                    key={t}
                    data-testid={`request-type-${t.replace(/\s+/g, '-').toLowerCase()}`}
                    onClick={() => setRequestType(t)}
                    className={`text-left text-sm rounded-lg border px-3 py-2 transition ${
                      requestType === t
                        ? "border-blue-600 bg-blue-50 text-blue-800"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500 mb-1 block">
                Area of interest (optional)
              </label>
              <Input
                data-testid="request-area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. STEM, digital literacy, teamwork"
              />
            </div>
            <div>
              <label className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500 mb-1 block">
                Note to teacher (optional)
              </label>
              <Textarea
                data-testid="request-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="Share what you're noticing at home…"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setModalOpen(false)}
              className="rounded-full"
            >
              Cancel
            </Button>
            <Button
              data-testid="request-submit-btn"
              onClick={submitRequest}
              disabled={!requestType || submitting}
              className="bg-slate-900 hover:bg-slate-800 text-white rounded-full"
            >
              {submitting ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending…</>
              ) : (
                <><Send className="w-4 h-4 mr-2" /> Send request</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
