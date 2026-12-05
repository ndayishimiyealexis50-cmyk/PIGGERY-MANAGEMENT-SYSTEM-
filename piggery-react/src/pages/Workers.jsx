import WorkerContractManager from "../components/WorkerContractManager";
import { WorkerTaskChart } from "../components/TaskManager";
import { C, S } from '../utils/constants';
import React, { useState, useEffect } from "react";
import { getAllUserProfiles, updateUserProfile } from "../lib/firebase";
import { ROLE_OPTIONS, normalizeRole } from "../lib/roles";
import { safeSubmit } from "../utils/safeSubmit";

const ROLE_LABELS = Object.fromEntries(ROLE_OPTIONS.map(role => [role.value, role.label]));

export default function Workers({ users, setUsers, tasks = [], user }) {
  const [saving, setSaving] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastCheck, setLastCheck] = useState("");
  const [roleChoice, setRoleChoice] = useState({});
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [workerTab, setWorkerTab] = useState("workers");

  const pending = users.filter(u => !u.approved && !u.removed);
  const approved = users.filter(u => u.approved && !u.removed);
  const removed = users.filter(u => u.removed);

  async function saveRole(uid, approve = false) {
    const role = roleChoice[uid] || "worker";
    const result = await safeSubmit(async () => {
      await updateUserProfile(uid, approve ? { role, approved: true, removed: false } : { role });
    }, {
      requestKey: `user-role:${uid}:${role}:${approve}`,
      onSavingChange: value => setSaving(value ? uid : null),
    });
    if (!result.ok) return;
    setUsers(prev => prev.map(u => (u.uid || u.id) === uid
      ? { ...u, role, ...(approve ? { approved: true, removed: false } : {}) }
      : u));
    const target = users.find(u => (u.uid || u.id) === uid);
    window._addAuditLog?.("edit", `${target?.name || uid} assigned ${ROLE_LABELS[role]}${approve ? " and approved" : ""}`);
  }

  async function setApproval(uid, approved) {
    setSaving(uid);
    setError("");
    try {
      const patch = approved ? { approved: true, removed: false } : { approved: false };
      await updateUserProfile(uid, patch);
      setUsers(prev => prev.map(u => (u.uid || u.id) === uid ? { ...u, ...patch } : u));
      window._addAuditLog?.("edit", `${approved ? "Approved" : "Revoked approval for"} ${users.find(u => (u.uid || u.id) === uid)?.name || uid}`);
    } catch (e) {
      console.error("Approval update failed:", e);
      setError(e.message || "Could not update user approval.");
    }
    setSaving(null);
  }

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 4000);
    return () => clearInterval(t);
  }, []);

  async function refresh() {
    setRefreshing(true);
    setError("");
    try {
      const fresh = await getAllUserProfiles();
      if (fresh.length) setUsers(fresh);
      setLastCheck(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Kigali" }));
    } catch (e) {
      console.error("User refresh failed:", e);
      setError(e.message || "Could not refresh users.");
    }
    setRefreshing(false);
  }

  async function reject(uid) {
    setSaving(uid);
    setError("");
    try {
      const rw = users.find(u => (u.uid || u.id) === uid);
      await updateUserProfile(uid, { approved: false, removed: true });
      setUsers(prev => prev.map(u => (u.uid || u.id) === uid ? { ...u, approved: false, removed: true } : u));
      window._addAuditLog?.("delete", `Worker registration rejected & deleted: ${rw ? rw.name : uid}`);
    } catch (e) {
      console.error("Reject user failed:", e);
      setError(e.message || "Could not reject user.");
    }
    setSaving(null);
  }

  async function removeWorker(uid) {
    const w = users.find(u => (u.uid || u.id) === uid);
    if (!window.confirm(`Remove ${w ? w.name : "this worker"}? They will lose access but ALL their data stays intact and can be restored.`)) return;
    await setApproval(uid, false);
  }

  return (
    <div style={{ paddingBottom: 40 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
        <div style={S.h1}>👷 Worker Management</div>
        <button onClick={refresh} disabled={refreshing} style={{ padding: "7px 14px", borderRadius: 8, border: "none", cursor: "pointer", background: C.accentSoft, color: C.accent, fontWeight: 700, fontSize: 12, fontFamily: "inherit", display: "flex", alignItems: "center", gap: 6 }}>
          <span style={refreshing ? { display: "inline-block", animation: "spin .8s linear infinite" } : {}}>🔄</span>
          {refreshing ? "Checking…" : "Refresh"}
        </button>
      </div>
      <div style={{ ...S.sub, marginBottom: 12 }}>{approved.length} active · {pending.length} pending{lastCheck && " · Last checked: " + lastCheck}</div>
      {error && <div role="alert" style={{ ...S.card, color: "#b91c1c", marginBottom: 12 }}>{error}</div>}

      {/* Sub-tabs */}
      <div style={{ display: "flex", gap: 5, marginBottom: 18, background: "rgba(0,0,0,.05)", borderRadius: 11, padding: 4 }}>
        {[{ id: "workers", label: "👷 Workers" }, { id: "contracts", label: "📄 Contracts" }].map(t => (
          <button key={t.id} onClick={() => setWorkerTab(t.id)} style={{ flex: 1, padding: "8px 10px", borderRadius: 8, border: "none", background: workerTab === t.id ? C.accent : "transparent", color: workerTab === t.id ? "#fff" : C.muted, fontWeight: workerTab === t.id ? 700 : 500, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit" }}>{t.label}</button>
        ))}
      </div>

      {workerTab === "contracts" && <WorkerContractManager users={users} />}

      {workerTab === "workers" && <>
        {/* Pending Approvals */}
        {pending.length > 0 && (
          <div style={{ ...S.card, marginBottom: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.amber, marginBottom: 10 }}>⏳ Pending Approval ({pending.length})</div>
            {pending.map(w => {
              const id = w.uid || w.id;
              return (
                <div key={id} style={{ borderRadius: 10, border: "1px solid rgba(245,158,11,.2)", background: "rgba(245,158,11,.04)", padding: "12px 14px", marginBottom: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: "50%", background: "rgba(245,158,11,.15)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>👤</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, color: C.text, fontSize: 13 }}>{w.name}</div>
                      <div style={{ fontSize: 11, color: C.faint, marginTop: 1 }}>{w.email || w.username}</div>
                      <div style={{ fontSize: 11, color: C.amber, marginTop: 2 }}>Role is selected and saved with approval.</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <select aria-label={`Role for ${w.name}`} value={roleChoice[id] || "worker"} onChange={e => setRoleChoice(prev => ({ ...prev, [id]: e.target.value }))} style={{ flex: 1, minWidth: 150, padding: "8px 10px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--surface)", color: C.text, font: "inherit" }}>
                      {ROLE_OPTIONS.map(role => <option key={role.value} value={role.value}>{role.label}</option>)}
                    </select>
                    <button style={{ flex: 1, padding: "8px 14px", borderRadius: 8, border: "1px solid var(--primary)", background: "var(--primary)", color: "var(--primary-text)", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}
                      disabled={saving === id} onClick={() => saveRole(id, true)}>
                      {saving === id ? "Saving…" : "✓ Approve"}
                    </button>
                    {w.removed && <button style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid rgba(59,130,246,.3)", background: "rgba(59,130,246,.08)", color: "#60a5fa", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }} disabled={saving === id} onClick={() => reject(id)}>✗ Discard</button>}
                    {!w.removed && (
                    <button style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid rgba(239,68,68,.3)", background: "rgba(239,68,68,.07)", color: "#f87171", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}
                        disabled={saving === id} onClick={() => reject(id)}>{saving === id ? "⏳" : "✗ Reject"}</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {pending.length === 0 && <div style={{ ...S.card, textAlign: "center", color: C.faint, fontSize: 13, marginBottom: 12 }}>✅ No pending approvals.</div>}

        {/* Active Workers */}
        <div style={S.card}>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.accent, marginBottom: 12 }}>✅ Active Workers ({approved.length})</div>
          {approved.length === 0 && <div style={{ color: C.faint, fontSize: 13 }}>No approved workers yet.</div>}
          {approved.map(w => {
            const id = w.uid || w.id;
            const isExp = expanded === id;
            const role = normalizeRole(w.role);
            const roleLabel = ROLE_LABELS[role];
            const isSelf = id === (user?.uid || user?.id);
            return (
              <div key={id} style={{ borderRadius: 10, border: "1px solid rgba(255,255,255,.07)", marginBottom: 8, overflow: "hidden" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", cursor: "pointer", background: "rgba(255,255,255,.02)" }} onClick={() => setExpanded(isExp ? null : id)}>
                  <div style={{ width: 34, height: 34, borderRadius: "50%", background: "var(--primary-soft)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, flexShrink: 0 }}>👤</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, color: C.text, fontSize: 13 }}>{w.name}</div>
                    <div style={{ fontSize: 11, color: C.faint, marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{w.email || w.username}</div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: C.accent, background: C.accentSoft, padding: "2px 9px", borderRadius: 10, flexShrink: 0 }}>{roleLabel}</span>
                  <span style={{ color: C.faint, fontSize: 11, flexShrink: 0 }}>{isExp ? "▲" : "▼"}</span>
                </div>
                {isExp && (
                  <div style={{ padding: "12px 14px", borderTop: "1px solid rgba(255,255,255,.06)", background: "rgba(0,0,0,.12)" }}>
                    <div style={{ fontSize: 11, color: C.faint, marginBottom: 10 }}>UID: <span style={{ color: C.sub, fontFamily: "monospace" }}>{id}</span></div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <select aria-label={`Role for ${w.name}`} value={roleChoice[id] || role} onChange={e => setRoleChoice(prev => ({ ...prev, [id]: e.target.value }))} disabled={isSelf || saving === id} style={{ flex: 1, minWidth: 140, padding: "7px 10px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--surface)", color: C.text, font: "inherit" }}>
                        {ROLE_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                      </select>
                      <button onClick={() => saveRole(id)} disabled={isSelf || saving === id || (roleChoice[id] || role) === role} style={{ padding: "7px 14px", borderRadius: 8, border: "1px solid rgba(167,139,250,.35)", background: "rgba(167,139,250,.08)", color: "#a78bfa", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>{saving === id ? "Saving…" : "Save Role"}</button>
                      <button onClick={() => setApproval(id, false)} disabled={isSelf || saving === id} style={{ padding: "7px 14px", borderRadius: 8, border: "1px solid rgba(239,68,68,.3)", background: "rgba(239,68,68,.07)", color: "#f87171", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>{saving === id ? "Saving…" : "Revoke Approval"}</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Removed Workers */}
        {removed.length > 0 && (
          <div style={{ ...S.card, marginTop: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.muted, marginBottom: 10 }}>🚫 Removed Workers ({removed.length})</div>
            {removed.map(w => {
              const id = w.uid || w.id;
              return (
                <div key={id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", opacity: 0.65, borderRadius: 8, borderBottom: "1px solid rgba(255,255,255,.04)" }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: C.muted, fontSize: 13 }}>{w.name}</div>
                    <div style={{ fontSize: 11, color: C.faint }}>{w.email || w.username}</div>
                    <div style={{ fontSize: 11, color: C.sub, marginTop: 1 }}>{ROLE_LABELS[normalizeRole(w.role)]}</div>
                  </div>
                  <button style={{ padding: "6px 12px", borderRadius: 8, border: "1px solid rgba(59,130,246,.3)", background: "rgba(59,130,246,.08)", color: "#60a5fa", fontWeight: 700, fontSize: 11, cursor: "pointer", fontFamily: "inherit" }}
                    disabled={saving === id} onClick={() => setApproval(id, true)}>{saving === id ? "⏳" : "↩ Restore"}</button>
                </div>
              );
            })}
          </div>
        )}

        {approved.length > 0 && <WorkerTaskChart users={users} tasks={tasks} />}
      </>}
    </div>
  );
}
