import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Check, X } from "lucide-react";
import { api, errMsg } from "../api";
import { useAuth } from "../auth";
import { Shift, Swap, SwapStatus } from "../types";
import { prettyDate } from "../utils";

const LABEL: Record<SwapStatus, string> = {
  pending_colleague: "Waiting for colleague",
  pending_manager: "Waiting for manager",
  approved: "Approved & applied",
  declined: "Declined by colleague",
  rejected: "Rejected by manager",
  cancelled: "Cancelled",
};
const fmt = (s: Shift) => `${prettyDate(s.date)} ${s.startTime}–${s.endTime}`;

export default function SwapsPage() {
  const { user } = useAuth();
  const [swaps, setSwaps] = useState<Swap[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setSwaps((await api.get("/swaps")).data);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function act(path: string, body?: object) {
    setError("");
    try {
      await api.patch(path, body);
      await load();
    } catch (e) {
      setError(errMsg(e));
      load();
    }
  }

  if (loading) return <div className="center">Loading swap requests…</div>;
  const isManager = user?.role === "manager";

  return (
    <div>
      <div className="page-head"><h2>Shift swap requests</h2></div>
      {error && <div className="alert error" onClick={() => setError("")}>{error}</div>}
      {swaps.length === 0 && <div className="card empty">No swap requests yet. Employees can request one from the roster.</div>}
      <div className="list">
        {swaps.map((s) => {
          const iAmColleague = s.colleague._id === user?._id;
          const iAmRequester = s.requester._id === user?._id;
          return (
            <div className="card swap" key={s._id}>
              <div className="swap-main">
                <div>
                  <strong>{s.requester.name}</strong> <ArrowRight size={14} /> <strong>{s.colleague.name}</strong>
                  <div className="muted">
                    {fmt(s.shift)}{s.targetShift ? <> &nbsp;⇄&nbsp; {fmt(s.targetShift)}</> : " (colleague takes the shift)"}
                  </div>
                  {s.reason && <div className="small">“{s.reason}”</div>}
                  {s.managerNote && <div className="small">Manager note: {s.managerNote}</div>}
                </div>
                <span className={`badge st-${s.status}`}>{LABEL[s.status]}</span>
              </div>

              <div className="swap-actions">
                {iAmColleague && s.status === "pending_colleague" && (
                  <>
                    <button className="btn primary" onClick={() => act(`/swaps/${s._id}/respond`, { accept: true })}><Check size={15} /> Accept</button>
                    <button className="btn danger" onClick={() => act(`/swaps/${s._id}/respond`, { accept: false })}><X size={15} /> Decline</button>
                  </>
                )}
                {isManager && s.status === "pending_manager" && (
                  <>
                    <input placeholder="Optional note" value={notes[s._id] ?? ""} onChange={(e) => setNotes({ ...notes, [s._id]: e.target.value })} />
                    <button className="btn primary" onClick={() => act(`/swaps/${s._id}/decision`, { approve: true, note: notes[s._id] })}><Check size={15} /> Approve</button>
                    <button className="btn danger" onClick={() => act(`/swaps/${s._id}/decision`, { approve: false, note: notes[s._id] })}><X size={15} /> Reject</button>
                  </>
                )}
                {isManager && s.status === "pending_colleague" && <span className="muted small">Manager can approve only after the colleague accepts.</span>}
                {iAmRequester && (s.status === "pending_colleague" || s.status === "pending_manager") && (
                  <button className="btn ghost" onClick={() => act(`/swaps/${s._id}/cancel`)}>Cancel request</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
