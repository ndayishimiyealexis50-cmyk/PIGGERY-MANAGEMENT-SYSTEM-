import { doc, updateDoc } from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { C, S } from "../utils/constants";
import { fmtRWF } from "../utils/helpers";

export default function BonusHRReview({ user, requests }) {
  const isAdmin = user?.role?.toLowerCase() === "admin";
  const isHR = user?.jobTitle === "hr_officer";
  if (!isAdmin && !isHR) return null;

  const me = auth.currentUser?.uid;
  const list = (requests || []).filter(r =>
    ["pending", "consulted"].includes(r.status) && r.approvalStatus &&
    (isAdmin || (r.approvalStatus === "pending" && r.createdBy !== me)));

  async function review(r, decision) {
    const note = window.prompt("Note (optional)");
    if (note === null) return;
    try {
      await updateDoc(doc(db, "bonusRequests", r.id), {
        approvalStatus: decision, reviewedBy: user.name,
        reviewedAt: new Date().toISOString(), reviewNote: note,
      });
      alert("Review saved ✅");
    } catch (e) { alert("Review failed: " + e.message); }
  }

  if (!list.length) return null;
  const label = { pending: "⏳ Waiting for HR", reviewed: "✅ HR reviewed", rejected: "❌ HR rejected" };

  return (
    <div style={{ ...S.card, marginBottom: 12 }}>
      <div style={{ fontWeight: 700, color: C.text, marginBottom: 8 }}>🔎 HR Review</div>
      {list.map(r => (
        <div key={r.id} style={{ marginBottom: 12, fontSize: 12, color: C.muted }}>
          <b>{r.workerName}</b> — {r.reason}
          {r.suggestedAmount > 0 && ` · ${fmtRWF(r.suggestedAmount)}`}
          <div>{r.description}</div>
          <div>{label[r.approvalStatus]} {r.reviewNote}</div>
          {isHR && (
            <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
              <button onClick={() => review(r, "reviewed")} style={{ ...S.btn("#16a34a"), flex: 1 }}>✅ Reviewed</button>
              <button onClick={() => review(r, "rejected")} style={{ ...S.btn("#dc2626"), flex: 1 }}>❌ Reject</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
