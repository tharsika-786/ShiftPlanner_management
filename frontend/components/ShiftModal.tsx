import { FormEvent, useState } from "react";
import { api, errMsg } from "../api";
import { Employee } from "../types";
import { prettyDate } from "../utils";

interface Props {
  rosterId: string;
  employee: Employee;
  date: string;
  onClose: () => void;
  onDone: () => void;
}

export default function ShiftModal({ rosterId, employee, date, onClose, onDone }: Props) {
  const [label, setLabel] = useState("Morning");
  const [startTime, setStart] = useState("09:00");
  const [endTime, setEnd] = useState("17:00");
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api.post("/shifts", { roster: rosterId, employee: employee._id, date, label, startTime, endTime });
      onDone();
    } catch (err) {
      setError(errMsg(err));
    }
  }

  return (
    <div className="modal-bg" onClick={onClose}>
      <form className="card modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h3>Add shift</h3>
        <p className="muted">{employee.name} · {prettyDate(date)}</p>
        <label>Label<input value={label} onChange={(e) => setLabel(e.target.value)} /></label>
        <div className="row">
          <label>Start<input type="time" value={startTime} onChange={(e) => setStart(e.target.value)} required /></label>
          <label>End<input type="time" value={endTime} onChange={(e) => setEnd(e.target.value)} required /></label>
        </div>
        {error && <div className="alert error">{error}</div>}
        <div className="row end">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary">Add shift</button>
        </div>
      </form>
    </div>
  );
}
