import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  getStudents, getTemplates, getEvidence, issueBadge,
} from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { BadgeIcon } from "./BadgeIcon";
import TeacherInbox from "./TeacherInbox";
import {
  ArrowRight, CheckCircle2, FileText, Loader2, ShieldCheck, Sparkles, User2,
} from "lucide-react";

const Section = ({ label, title, right, children }) => (
  <div>
    <div className="flex items-end justify-between mb-4">
      <div>
        <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">
          {label}
        </div>
        <div className="mt-1 font-display font-semibold text-xl text-slate-900">
          {title}
        </div>
      </div>
      {right}
    </div>
    {children}
  </div>
);

const initials = (name = "") =>
  name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();

export default function TeacherView({ onBadgeIssued }) {
  const [students, setStudents] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [evidence, setEvidence] = useState([]);
  const [loadingEvidence, setLoadingEvidence] = useState(false);
  const [note, setNote] = useState("");
  const [issuing, setIssuing] = useState(false);
  const [justIssued, setJustIssued] = useState(null);

  useEffect(() => {
    Promise.all([getStudents(), getTemplates()])
      .then(([s, t]) => {
        setStudents(s);
        setTemplates(t);
        if (s[0]) setSelectedStudent(s[0]);
      })
      .catch(() => toast.error("Could not load classroom data"));
  }, []);

  useEffect(() => {
    if (selectedStudent && selectedTemplate) {
      setLoadingEvidence(true);
      getEvidence(selectedStudent.id, selectedTemplate.id)
        .then(setEvidence)
        .finally(() => setLoadingEvidence(false));
    } else {
      setEvidence([]);
    }
  }, [selectedStudent, selectedTemplate]);

  const canIssue = selectedStudent && selectedTemplate && !issuing;

  const handleIssue = async () => {
    if (!canIssue) return;
    setIssuing(true);
    try {
      const badge = await issueBadge({
        student_id: selectedStudent.id,
        template_id: selectedTemplate.id,
        teacher_name: "Ms. Chen",
        note,
      });
      setJustIssued(badge);
      toast.success(`Badge issued to ${selectedStudent.name}`, {
        description: `${badge.template_name} · Verified on-chain`,
      });
      // small delay so teacher sees the success confirmation state
      setTimeout(() => onBadgeIssued && onBadgeIssued(badge), 1400);
    } catch (e) {
      toast.error("Could not issue badge. Please try again.");
    } finally {
      setIssuing(false);
    }
  };

  const heading = useMemo(() => {
    const name = "Ms. Chen";
    const cls = students[0]?.class_name || "STEM Lab";
    return { name, cls };
  }, [students]);

  return (
    <div data-testid="teacher-view" className="space-y-8">
      {/* Family requests inbox (only shown if pending requests exist) */}
      <TeacherInbox />

      {/* Header banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 flex items-start justify-between gap-6 flex-wrap">
        <div>
          <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">
            Signed in as Teacher (demo)
          </div>
          <div className="mt-1 font-display font-semibold text-2xl text-slate-900">
            Welcome back, {heading.name}
          </div>
          <div className="mt-1 text-sm text-slate-600">{heading.cls} · {students.length} students</div>
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-blue-50 border border-blue-100 px-3 py-2 text-sm text-blue-700">
          <Sparkles className="w-4 h-4" />
          Pick a student → pick a badge → review evidence → issue.
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: students */}
        <div className="lg:col-span-3">
          <Section label="Step 1" title="Select student">
            <div
              data-testid="student-list"
              className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden"
            >
              {students.map((s) => {
                const active = selectedStudent?.id === s.id;
                return (
                  <button
                    key={s.id}
                    data-testid={`student-row-${s.id}`}
                    onClick={() => setSelectedStudent(s)}
                    className={`w-full text-left flex items-center gap-3 px-4 py-3 transition ${
                      active ? "bg-slate-900 text-white" : "hover:bg-slate-50"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-display font-semibold text-sm ${
                        active ? "bg-white/10 text-white" : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {initials(s.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={`font-medium truncate ${active ? "text-white" : "text-slate-900"}`}>
                        {s.name}
                      </div>
                      <div className={`text-xs truncate ${active ? "text-slate-300" : "text-slate-500"}`}>
                        {s.grade}
                      </div>
                    </div>
                    {active && <ArrowRight className="w-4 h-4 text-white" />}
                  </button>
                );
              })}
            </div>
          </Section>
        </div>

        {/* Middle: templates */}
        <div className="lg:col-span-5">
          <Section label="Step 2" title="Choose a badge template">
            <div className="grid sm:grid-cols-2 gap-3">
              {templates.map((t) => {
                const active = selectedTemplate?.id === t.id;
                return (
                  <button
                    key={t.id}
                    data-testid={`template-card-${t.id}`}
                    onClick={() => setSelectedTemplate(t)}
                    className={`text-left rounded-2xl border p-4 transition-all ${
                      active
                        ? "border-blue-600 bg-blue-50/40 ring-2 ring-blue-100"
                        : "border-slate-200 bg-white hover:border-slate-400"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="w-11 h-11 rounded-lg flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: t.color }}
                      >
                        <BadgeIcon name={t.icon} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">
                          {t.category} · {t.level}
                        </div>
                        <div className="font-display font-semibold text-slate-900 mt-0.5">
                          {t.name}
                        </div>
                        <div className="text-xs text-slate-600 mt-1 line-clamp-2">
                          {t.description}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </Section>
        </div>

        {/* Right: evidence + issue action */}
        <div className="lg:col-span-4">
          <Section label="Step 3" title="Review & Issue">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5">
              {selectedStudent && selectedTemplate ? (
                <>
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-lg flex items-center justify-center text-white shrink-0" style={{ backgroundColor: selectedTemplate.color }}>
                      <BadgeIcon name={selectedTemplate.icon} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display font-semibold text-slate-900">
                        {selectedTemplate.name}
                      </div>
                      <div className="text-xs text-slate-600 flex items-center gap-1.5">
                        <User2 className="w-3.5 h-3.5" /> for {selectedStudent.name}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500 mb-2">
                      Evidence
                    </div>
                    {loadingEvidence ? (
                      <div className="text-sm text-slate-500 flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" /> Loading evidence…
                      </div>
                    ) : (
                      <ul className="space-y-2" data-testid="evidence-list">
                        {evidence.map((e) => (
                          <li key={e.label} className="flex gap-3 rounded-lg bg-slate-50 border border-slate-100 p-3">
                            <FileText className="w-4 h-4 mt-0.5 text-slate-500 shrink-0" />
                            <div className="text-sm">
                              <div className="font-medium text-slate-900">{e.label}</div>
                              <div className="text-slate-600">{e.detail}</div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <label className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500 mb-1 block">
                      Teacher note (optional)
                    </label>
                    <Textarea
                      data-testid="issue-note"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Add a short note the student and their family will see…"
                      rows={2}
                    />
                  </div>

                  {justIssued ? (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3 animate-in">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5" />
                      <div className="text-sm">
                        <div className="font-semibold text-emerald-900">
                          Badge issued & verified on-chain
                        </div>
                        <div className="text-emerald-800 font-mono-tag text-xs mt-0.5">
                          {justIssued.tx_hash}
                        </div>
                        <div className="text-emerald-700 mt-1 text-xs">Redirecting to student wallet…</div>
                      </div>
                    </div>
                  ) : (
                    <Button
                      data-testid="issue-badge-btn"
                      onClick={handleIssue}
                      disabled={!canIssue}
                      className="w-full h-11 bg-slate-900 hover:bg-slate-800 text-white rounded-full"
                    >
                      {issuing ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Issuing…</>
                      ) : (
                        <><ShieldCheck className="w-4 h-4 mr-2" /> Issue Badge</>
                      )}
                    </Button>
                  )}
                </>
              ) : (
                <div className="text-sm text-slate-500 py-8 text-center">
                  Select a student and a badge template to review evidence.
                </div>
              )}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
