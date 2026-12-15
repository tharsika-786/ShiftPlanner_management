import { FormEvent, useMemo, useState } from "react";
import { api, errMsg } from "../api";
import { Employee, Shift } from "../types";
import { prettyDate, todayStr } from "../utils";

interface Props {
  shift: Shift;
  me: Employee;
  employees: Employee[];
  shifts: Shift[];
  onClose: () => void;
  onDone: () => void;
}

export default function SwapModal({ shift, me, employees, shifts, onClose, onDone }: Props) {
  const colleagues = employees.filter((e) => e._id !== me._id);
  const [colleagueId, setColleagueId] = useState(colleagues[0]?._id ?? "");
  const [targetId, setTargetId] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const targets = useMemo(
    () => shifts.filter((s) => s.employee === colleagueId && s.date >= todayStr()),
    [shifts, colleagueId]
  );

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/swaps", { shiftId: shift._id, colleagueId, targetShiftId: targetId || undefined, reason });
      onDone();
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  }

  return (
    <div className="modal-bg" onClick={onClose}>
      <form className="card modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h3>Request a shift swap</h3>
        <p className="muted">Your shift: <strong>{prettyDate(shift.date)} · {shift.startTime}–{shift.endTime}</strong></p>
        <label>Swap with
          <select value={colleagueId} onChange={(e) => { setColleagueId(e.target.value); setTargetId(""); }} required>
            {colleagues.map((c) => <option key={c._id} value={c._id}>{c.name} ({c.position})</option>)}
          </select>
        </label>
        <label>In exchange for (optional)
          <select value={targetId} onChange={(e) => setTargetId(e.target.value)}>
            <option value="">Nothing, they just take my shift</option>
            {targets.map((t) => <option key={t._id} value={t._id}>{prettyDate(t.date)} · {t.startTime}–{t.endTime}</option>)}
          </select>
        </label>
        <label>Reason<input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="e.g. family event" /></label>
        <p className="muted small">Your colleague must accept first, then a manager gives the final approval. Nothing changes until both approve.</p>
        {error && <div className="alert error">{error}</div>}
        <div className="row end">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={busy || !colleagueId}>Send request</button>
        </div>
      </form>
    </div>
  );
}
