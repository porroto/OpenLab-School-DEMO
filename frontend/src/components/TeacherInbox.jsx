import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { listFamilyRequests, respondFamilyRequest, getFamilyResponseTypes, aiDraftResponse } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Inbox, MessageSquare, Send, Loader2, CheckCircle2, Sparkles } from "lucide-react";

const fmtDateTime = (iso) => {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium", timeStyle: "short",
    });
  } catch { return ""; }
};

export default function TeacherInbox({ onResponded }) {
  const [pending, setPending] = useState([]);
  const [responseTypes, setResponseTypes] = useState([]);
  const [active, setActive] = useState(null);
  const [responseType, setResponseType] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [drafting, setDrafting] = useState(false);

  const draftWithAI = async () => {
    if (!active || !responseType) return;
    setDrafting(true);
    try {
      const { draft_note } = await aiDraftResponse(active.id, {
        response_type: responseType,
      });
      setNote(draft_note);
      toast.success("Draft ready — please review & edit before sending");
    } catch {
      toast.error("Could not generate AI draft");
    } finally {
      setDrafting(false);
    }
  };

  const refresh = async () => {
    const [reqs, types] = await Promise.all([
      listFamilyRequests({ status: "pending" }),
      getFamilyResponseTypes(),
    ]);
    setPending(reqs);
    setResponseTypes(types.response_types);
  };

  useEffect(() => { refresh(); }, []);

  const openRespond = (r) => {
    setActive(r);
    setResponseType(responseTypes[0] || "");
    setNote("");
  };

  const submit = async () => {
    if (!active || !responseType) return;
    setSubmitting(true);
    try {
      await respondFamilyRequest(active.id, {
        response_type: responseType,
        response_note: note,
        teacher_name: "Ms. Chen",
      });
      toast.success("Guidance sent to the family");
      setActive(null);
      await refresh();
      onResponded && onResponded();
    } catch {
      toast.error("Could not send response");
    } finally {
      setSubmitting(false);
    }
  };

  if (pending.length === 0) return null;

  return (
    <div
      data-testid="teacher-inbox"
      className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5"
    >
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center">
            <Inbox className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] tracking-[0.2em] uppercase font-bold text-amber-700">
              Family requests
            </div>
            <div className="font-display font-semibold text-slate-900">
              {pending.length} awaiting your response
            </div>
          </div>
        </div>
      </div>
      <ul className="mt-4 space-y-2" data-testid="teacher-inbox-list">
        {pending.map((r) => (
          <li key={r.id} className="rounded-xl bg-white border border-amber-100 p-3 flex items-start gap-3">
            <MessageSquare className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="text-sm">
                <strong className="text-slate-900">{r.student_name}</strong>&apos;s family
                {" "}· <span className="text-slate-700">{r.request_type}</span>
              </div>
              {r.note && (
                <div className="text-xs text-slate-600 mt-0.5 italic truncate">&ldquo;{r.note}&rdquo;</div>
              )}
              <div className="text-[11px] text-slate-500 mt-0.5">{fmtDateTime(r.created_at)}</div>
            </div>
            <Button
              data-testid={`respond-btn-${r.id}`}
              size="sm"
              onClick={() => openRespond(r)}
              className="bg-slate-900 hover:bg-slate-800 text-white rounded-full"
            >
              Respond
            </Button>
          </li>
        ))}
      </ul>

      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent data-testid="teacher-respond-dialog" className="max-w-lg">
          {active && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display">
                  Respond to {active.student_name}&apos;s family
                </DialogTitle>
                <DialogDescription>
                  Family request: <strong>{active.request_type}</strong>
                  {active.note && ` — “${active.note}”`}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div>
                  <label className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500 mb-2 block">
                    Response type
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {responseTypes.map((t) => (
                      <button
                        key={t}
                        data-testid={`response-type-${t.replace(/\s+/g, '-').toLowerCase()}`}
                        onClick={() => setResponseType(t)}
                        className={`text-left text-sm rounded-lg border px-3 py-2 transition ${
                          responseType === t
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
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] tracking-[0.2em] uppercase font-bold text-slate-500">
                      Message to family
                    </label>
                    <button
                      data-testid="ai-draft-btn"
                      type="button"
                      onClick={draftWithAI}
                      disabled={!responseType || drafting}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-900 disabled:text-slate-400"
                    >
                      {drafting ? (
                        <><Loader2 className="w-3 h-3 animate-spin" /> Drafting…</>
                      ) : (
                        <><Sparkles className="w-3 h-3" /> Draft with AI</>
                      )}
                    </button>
                  </div>
                  <Textarea
                    data-testid="respond-note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={4}
                    placeholder="A short, warm recommendation the family will see. Or click Draft with AI."
                  />
                </div>
                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  You always approve — AI suggestions never publish without you.
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setActive(null)}
                  className="rounded-full"
                >
                  Cancel
                </Button>
                <Button
                  data-testid="respond-submit-btn"
                  onClick={submit}
                  disabled={!responseType || submitting}
                  className="bg-slate-900 hover:bg-slate-800 text-white rounded-full"
                >
                  {submitting ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending…</>
                  ) : (
                    <><Send className="w-4 h-4 mr-2" /> Send guidance</>
                  )}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
