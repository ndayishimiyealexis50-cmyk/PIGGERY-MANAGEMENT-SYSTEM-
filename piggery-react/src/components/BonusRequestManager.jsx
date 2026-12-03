/**
 * BonusRequestManager.jsx
 * Migrated from index.html §14c — BONUS REQUEST MANAGER
 *
 * Workers declare extra work → admin consults → suggests amount → approves.
 * Approved bonuses auto-add to the next salary generation.
 *
 * Props:
 *   user, users, bonusRequests, setBonusRequests, salaries, setSalaries
 *
 * External deps: fsSet, uid, toDay, isAdminUser, fmtRWF
 */

import { useState } from "react";
import { C, S } from "../styles";
import { fsSet } from "../lib/firestore";
import { uid, toDay, isAdminUser, fmtRWF } from "../utils/helpers";
import { safeSubmit } from "../utils/safeSubmit";
import { notifyChange } from "../lib/notify";

const BONUS_REASONS = [
  "Night duty / overnight watch",
  "Emergency care (pig giving birth)",
  "Extra weekend work",
  "Sick pig emergency response",
  "Farm cleaning extra session",
  "Market day assistance",
  "Special event / overtime",
  "Other extra work",
];

function StatusBadge({ status }) {
  const map = {
    pending:  { c: "#d97706", bg: "rgba(245,158,11,.1)",  b: "rgba(245,158,11,.3)",  l: "⏳ Pending" },
    consulted:{ c: "#2563eb", bg: "rgba(37,99,235,.1)",   b: "rgba(37,99,235,.3)",   l: "💬 Consulted" },
    approved: { c: "#16a34a", bg: "rgba(22,163,74,.1)",   b: "rgba(22,163,74,.3)",   l: "✅ Approved" },
    rejected: { c: "#dc2626", bg: "rgba(239,68,68,.1)",   b: "rgba(239,68,68,.3)",   l: "❌ Rejected" },
  };
  const s = map[status] || map.pending;
  return (
    <span style={{ background: s.bg, color: s.c, border: "1px solid " + s.b, padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700 }}>
      {s.l}
    </span>
  );
}

export default function BonusRequestManager({ user, users, bonusRequests, setBonusRequests, salaries, setSalaries }) {
  const isAdmin = isAdminUser(user);
  const [tab, setTab]       = useState(isAdmin ? "pending" : "request");
  const [toast, setToast]   = useState(null);
  const [saving, setSaving] = useState(false);
  const [savingRequestId, setSavingRequestId] = useState(null);
  const [amounts, setAmounts] = useState({});
  const [saveResults, setSaveResults] = useState({});

  // Worker request form
  const [reqForm, setReqForm] = useState({ reason: "", description: "", date: toDay(), workedHours: "" });

  const showToast = (msg, type = "success") => { setToast({ msg, type }); setTimeout(() => setToast(null), 3800); };

  const myRequests    = (bonusRequests || []).filter(r => r.workerId === user.uid || r.workerId === user.id);
  const pendingReqs   = (bonusRequests || []).filter(r => r.status === "pending" || r.status === "consulted");

  // ── Worker: submit ──────────────────────────────────────────────
  async function submitRequest() {
    if (!reqForm.reason.trim() || !reqForm.description.trim()) { showToast("Please fill in reason and description.", "error"); return; }
    setSaving(true);
    const rec = {
      id: uid(), workerId: user.uid || user.id, workerName: user.name,
      reason: reqForm.reason, description: reqForm.description,
      date: reqForm.date, workedHours: reqForm.workedHours || "",
      status: "pending", suggestedAmount: 0, adminNote: "",
      createdAt: new Date().toISOString(),
    };
    const updated = [...(bonusRequests || []), rec];
    const result = await safeSubmit(
      () => fsSet("bonusRequests", updated, { throwOnError: true }),
      { requestKey: `bonus-request:${rec.id}`, onSavingChange: setSaving, successText: "Bonus request submitted" },
    );
    if (!result.ok) { setSaving(false); return; }
    setBonusRequests(updated);
    setReqForm({ reason: "", description: "", date: toDay(), workedHours: "" });
    window._addAuditLog?.("add", "Bonus request submitted by worker");
    showToast("✅ Bonus request submitted! Admin will review it.");
    setSaving(false);
  }

  async function updateBonusStatus(id, status) {
    const request = (bonusRequests || []).find(r => r.id === id);
    if (!request) return;

    const amount = Number(amounts[id] ?? request.suggestedAmount ?? request.amount);
    if (status === "approved" && (!Number.isFinite(amount) || amount <= 0)) {
      setSaveResults(prev => ({ ...prev, [id]: "Not saved ❌ Enter a valid bonus amount (RWF)." }));
      return;
    }

    const updated = (bonusRequests || []).map(r => r.id === id ? {
      ...r,
      status,
      ...(status === "approved" ? {
        amount,
        suggestedAmount: amount,
        approvedAt: new Date().toISOString(),
        approvedBy: user.name,
      } : {
        rejectedAt: new Date().toISOString(),
        rejectedBy: user.name,
      }),
    } : r);

    setSavingRequestId(id);
    setSaveResults(prev => ({ ...prev, [id]: "" }));
    try {
      await fsSet("bonusRequests", updated, { throwOnError: true });
      setBonusRequests(updated);
      const notificationSent = await notifyChange("bonusRequests", status, {
        ...request,
        title: `Bonus request ${status}`,
      });
      const result = notificationSent
        ? "Saved ✅"
        : "Saved ✅ — worker notification could not be sent.";
      setSaveResults(prev => ({ ...prev, [id]: result }));
      showToast(result, notificationSent ? "success" : "error");
      window._addAuditLog?.(status === "approved" ? "approve" : "reject", `Bonus request ${status} for ${request.workerName}`);
    } catch (error) {
      const reason = error?.message || error?.code || "Unexpected Firestore error.";
      const message = `Not saved ❌ ${reason}`;
      setSaveResults(prev => ({ ...prev, [id]: message }));
      showToast(message, "error");
    } finally {
      setSavingRequestId(null);
    }
  }

  const tabs = isAdmin
    ? [
      ["pending", `⏳ Pending (${pendingReqs.length})`],
      ["approved", `✅ Approved (${(bonusRequests || []).filter(r => r.status === "approved").length})`],
      ["rejected", `❌ Rejected (${(bonusRequests || []).filter(r => r.status === "rejected").length})`],
    ]
    : [["request", "➕ Declare Bonus"], ["mine", "📋 My Requests"]];
  const adminRequests = (bonusRequests || [])
    .filter(r => tab === "pending"
      ? r.status === "pending" || r.status === "consulted"
      : r.status === tab)
    .slice()
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));

  return (
    <div className="fade-in">
      {/* Toast */}
      {toast && (
        <div style={{ position: "fixed", top: 18, right: 18, zIndex: 9998, padding: "12px 20px", background: toast.type === "error" ? "rgba(254,242,242,.98)" : "rgba(240,253,244,.98)", border: "1px solid " + (toast.type === "error" ? "rgba(252,165,165,.8)" : "rgba(110,231,183,.8)"), borderRadius: 12, fontWeight: 700, fontSize: 13, color: toast.type === "error" ? "#dc2626" : "#065f46", boxShadow: "0 8px 30px rgba(0,0,0,.15)", backdropFilter: "blur(8px)" }}>
          {toast.msg}
        </div>
      )}

      {/* Banner */}
      <div style={{ background: "linear-gradient(135deg,#0c1f12 0%,#102316 55%,#0d1f10 100%)", borderRadius: 14, padding: "22px 24px", marginBottom: 18, boxShadow: "0 8px 28px rgba(0,0,0,.18)" }}>
        <div style={{ fontSize: 18, fontWeight: 800, color: "#fff", marginBottom: 3 }}>🌟 Bonus Requests</div>
        <div style={{ fontSize: 12, color: "rgba(255,255,255,.5)", marginBottom: 14 }}>{isAdmin ? "Review & approve worker bonus declarations" : "Declare extra work done for bonus consideration"}</div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {[
            { l: "Pending",   v: pendingReqs.length, c: "#fbbf24" },
            { l: "Approved",  v: (bonusRequests || []).filter(r => r.status === "approved").length, c: "#4ade80" },
            { l: "Total",     v: (bonusRequests || []).length, c: "rgba(255,255,255,.6)" },
          ].map(x => (
            <div key={x.l} style={{ background: "rgba(255,255,255,.08)", border: "1px solid rgba(255,255,255,.15)", borderRadius: 10, padding: "8px 14px", textAlign: "center", minWidth: 80 }}>
              <div style={{ fontSize: 9, color: x.c, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 }}>{x.l}</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: x.c }}>{x.v}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", background: "#f1f5f9", borderRadius: 10, padding: 3, marginBottom: 16, gap: 3, border: "1px solid #e2e8f0" }}>
        {tabs.map(([t, l]) => <button key={t} onClick={() => setTab(t)} style={{ ...S.tab(tab === t), flex: 1, borderRadius: 8, fontSize: 12, padding: "8px 10px" }}>{l}</button>)}
      </div>

      {/* ── Worker: request form ── */}
      {!isAdmin && tab === "request" && (
        <div style={S.card}>
          <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 4 }}>🌟 Declare Extra Work for Bonus</div>
          <div style={{ fontSize: 12, color: C.faint, marginBottom: 16 }}>Did you do extra work? Declare it here and admin will review and approve a bonus amount.</div>

          <div style={{ marginBottom: 12 }}>
            <label style={S.lbl}>Type of Extra Work</label>
            <select value={reqForm.reason} onChange={e => setReqForm(f => ({ ...f, reason: e.target.value }))} style={S.inp}>
              <option value="">— Select reason —</option>
              {BONUS_REASONS.map(r => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div style={{ marginBottom: 12 }}>
            <label style={S.lbl}>Description (what you did, when, why)</label>
            <textarea rows={3} placeholder="e.g. Stayed the whole night from 9pm to 6am while sow RW-001 was giving birth. Helped deliver 11 piglets safely." value={reqForm.description} onChange={e => setReqForm(f => ({ ...f, description: e.target.value }))} style={{ ...S.inp, resize: "vertical" }} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
            <div>
              <label style={S.lbl}>Date of Extra Work</label>
              <input type="date" value={reqForm.date} onChange={e => setReqForm(f => ({ ...f, date: e.target.value }))} style={S.inp} />
            </div>
            <div>
              <label style={S.lbl}>Hours Worked (optional)</label>
              <input type="number" min="0" max="24" placeholder="e.g. 9" value={reqForm.workedHours} onChange={e => setReqForm(f => ({ ...f, workedHours: e.target.value }))} style={S.inp} />
            </div>
          </div>

          <div style={{ background: "rgba(99,102,241,.06)", border: "1px solid rgba(99,102,241,.2)", borderRadius: 9, padding: "10px 14px", fontSize: 12, color: "#6366f1", marginBottom: 14 }}>
            💡 <strong>Note:</strong> You do not set the bonus amount — admin will review your request and suggest a fair amount based on the work done.
          </div>

          <button onClick={submitRequest} disabled={saving || !reqForm.reason || !reqForm.description}
            style={{ ...S.btn("#6366f1"), width: "100%", padding: "11px", fontSize: 14, opacity: (!reqForm.reason || !reqForm.description) ? 0.5 : 1 }}>
            {saving ? "Submitting…" : "🌟 Submit Bonus Request"}
          </button>
        </div>
      )}

      {/* ── Worker: my requests ── */}
      {!isAdmin && tab === "mine" && (
        <div>
          {myRequests.length === 0 ? (
            <div style={{ ...S.card, textAlign: "center", padding: 32, color: C.faint }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>🌟</div>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>No bonus requests yet</div>
              <div style={{ fontSize: 12 }}>Use the "Declare Bonus" tab to submit your first request.</div>
            </div>
          ) : myRequests.slice().reverse().map(r => (
            <div key={r.id} style={{ ...S.card, borderLeft: "4px solid " + (r.status === "approved" ? C.accent : r.status === "rejected" ? C.red : r.status === "consulted" ? C.blue : C.amber) }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13, color: C.text }}>{r.reason}</div>
                  <div style={{ fontSize: 11, color: C.faint }}>📅 {r.date} {r.workedHours ? `· ${r.workedHours} hrs` : ""}</div>
                </div>
                <StatusBadge status={r.status} />
              </div>
              <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.6, marginBottom: 8 }}>{r.description}</div>

              {r.status === "consulted" && (
                <div style={{ background: "rgba(37,99,235,.06)", border: "1px solid rgba(37,99,235,.2)", borderRadius: 8, padding: "10px 12px", fontSize: 12 }}>
                  <div style={{ fontWeight: 700, color: C.blue, marginBottom: 3 }}>💬 Admin is reviewing your request</div>
                  {r.adminNote && <div style={{ color: C.muted, marginTop: 3 }}>Note: <em>{r.adminNote}</em></div>}
                  <div style={{ color: C.faint, fontSize: 11, marginTop: 4 }}>The bonus amount will be added to your salary once approved.</div>
                </div>
              )}
              {r.status === "approved" && (
                <div style={{ background: "rgba(22,163,74,.06)", border: "1px solid rgba(22,163,74,.2)", borderRadius: 8, padding: "10px 12px", fontSize: 12 }}>
                  <div style={{ fontWeight: 700, color: C.accent }}>✅ Bonus Approved — {fmtRWF(r.suggestedAmount)}</div>
                  {r.adminNote && <div style={{ color: C.muted, marginTop: 3 }}>Admin note: <em>{r.adminNote}</em></div>}
                </div>
              )}
              {r.status === "rejected" && (
                <div style={{ background: "rgba(239,68,68,.06)", border: "1px solid rgba(239,68,68,.2)", borderRadius: 8, padding: "10px 12px", fontSize: 12, color: C.red }}>
                  ❌ Rejected{r.rejectionReason ? ` — ${r.rejectionReason}` : ""}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Admin: requests by status ── */}
      {isAdmin && (
        <div>
          {adminRequests.length === 0 ? (
            <div style={{ ...S.card, textAlign: "center", padding: 32, color: C.faint }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>{tab === "pending" ? "⏳" : "📋"}</div>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>No {tab} bonus requests</div>
            </div>
          ) : adminRequests.map(r => (
            <div key={r.id} style={{ ...S.card, borderLeft: "4px solid " + (r.status === "approved" ? C.accent : r.status === "rejected" ? C.red : C.amber) }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8, gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13, color: C.text }}>🧑‍🌾 {r.workerName || "Worker"}</div>
                  <div style={{ fontSize: 12, color: C.accent, fontWeight: 600 }}>Type: {r.reason || "Bonus request"}</div>
                  <div style={{ fontSize: 11, color: C.faint }}>📅 {r.date || "Date not provided"} · ⏱️ {r.workedHours || "—"} hrs</div>
                </div>
                <StatusBadge status={r.status} />
              </div>
              <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.6, background: C.elevated, padding: "10px 12px", borderRadius: 8, marginBottom: 12, border: "1px solid " + C.border }}>
                {r.description || "No description provided."}
              </div>
              {(r.status === "pending" || r.status === "consulted") && (
                <>
                  <label style={S.lbl}>Bonus amount (RWF)</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    placeholder="Enter approved amount"
                    value={amounts[r.id] ?? r.suggestedAmount ?? r.amount ?? ""}
                    onChange={e => setAmounts(prev => ({ ...prev, [r.id]: e.target.value }))}
                    style={{ ...S.inp, marginBottom: 10 }}
                    disabled={savingRequestId === r.id}
                  />
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button onClick={() => updateBonusStatus(r.id, "approved")} disabled={savingRequestId === r.id} style={{ ...S.btn(C.accent), fontSize: 12, padding: "7px 13px" }}>
                      {savingRequestId === r.id ? "Saving…" : "✅ Approve"}
                    </button>
                    <button onClick={() => updateBonusStatus(r.id, "rejected")} disabled={savingRequestId === r.id} style={{ ...S.btn(C.red), fontSize: 12, padding: "7px 13px" }}>
                      {savingRequestId === r.id ? "Saving…" : "❌ Reject"}
                    </button>
                  </div>
                </>
              )}
              {r.status === "approved" && (
                <div style={{ fontSize: 12, fontWeight: 700, color: C.accent }}>{fmtRWF(r.amount ?? r.suggestedAmount ?? 0)}</div>
              )}
              {saveResults[r.id] && (
                <div role="status" style={{ fontSize: 12, fontWeight: 700, marginTop: 8, color: saveResults[r.id].startsWith("Not saved") ? C.red : C.accent }}>
                  {saveResults[r.id]}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
