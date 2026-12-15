import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { api, errMsg } from "../api";
import { AuditEntry, HoursRow } from "../types";
import { addDays, mondayOf, prettyDate } from "../utils";

export default function ReportsPage() {
  const [weekStart, setWeekStart] = useState(mondayOf(new Date()));
  const [rows, setRows] = useState<HoursRow[]>([]);
  const [totals, setTotals] = useState({ hours: 0, overtime: 0 });
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    api.get(`/reports/hours?weekStart=${weekStart}`)
      .then((r) => { setRows(r.data.rows); setTotals(r.data.totals); })
      .catch((e) => setError(errMsg(e)));
  }, [weekStart]);
  useEffect(() => {
    api.get("/reports/audit?limit=15").then((r) => setAudit(r.data)).catch(() => undefined);
  }, []);

  const max = Math.max(1, ...rows.map((r) => Math.max(r.hours, r.limit)));

  return (
    <div>
      <div className="page-head">
        <h2>Hours & overtime</h2>
        <div className="week-nav">
          <button className="btn ghost" onClick={() => setWeekStart(addDays(weekStart, -7))}><ChevronLeft size={16} /></button>
          <strong>{prettyDate(weekStart)} – {prettyDate(addDays(weekStart, 6))}</strong>
          <button className="btn ghost" onClick={() => setWeekStart(addDays(weekStart, 7))}><ChevronRight size={16} /></button>
        </div>
      </div>
      {error && <div className="alert error">{error}</div>}
      <div className="stats">
        <div className="card stat"><small>Total hours</small><b>{totals.hours}h</b></div>
        <div className="card stat"><small>Overtime hours</small><b className={totals.overtime ? "ot-text" : ""}>{totals.overtime}h</b></div>
        <div className="card stat"><small>Employees</small><b>{rows.length}</b></div>
      </div>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Employee</th><th>Shifts</th><th>Hours worked</th><th>Limit</th><th>Overtime</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.employeeId}>
                <td>{r.name}<small className="muted"> {r.position}</small></td>
                <td>{r.shifts}</td>
                <td>
                  <div className="bar"><span className={r.overtime ? "ot" : ""} style={{ width: `${(r.hours / max) * 100}%` }} /><i style={{ left: `${(r.limit / max) * 100}%` }} /></div>
                  {r.hours}h
                </td>
                <td>{r.limit}h</td>
                <td className={r.overtime ? "ot-text" : ""}>{r.overtime}h</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>Recent activity</h3>
      <div className="card table-wrap">
        <table>
          <tbody>
            {audit.length === 0 && <tr><td className="muted">No activity yet</td></tr>}
            {audit.map((a) => (
              <tr key={a._id}><td>{new Date(a.createdAt).toLocaleString()}</td><td>{a.actorName ?? "system"}</td><td>{a.action}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
