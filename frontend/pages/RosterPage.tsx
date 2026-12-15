import { DragEvent, useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Repeat, Send, Trash2, GripVertical } from "lucide-react";
import { api, errMsg } from "../api";
import { useAuth } from "../auth";
import { Employee, Roster, Shift, Swap } from "../types";
import { addDays, DAY_NAMES, mondayOf, prettyDate, shiftHours, todayStr } from "../utils";
import ShiftModal from "../components/ShiftModal";
import SwapModal from "../components/SwapModal";

const TEMPLATES = [
  { label: "Morning", start: "06:00", end: "14:00" },
  { label: "Mid", start: "10:00", end: "18:00" },
  { label: "Evening", start: "14:00", end: "22:00" },
];

export default function RosterPage() {
  const { user } = useAuth();
  const isManager = user?.role === "manager";
  const [weekStart, setWeekStart] = useState(mondayOf(new Date()));
  const [roster, setRoster] = useState<Roster | null>(null);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [swaps, setSwaps] = useState<Swap[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [over, setOver] = useState("");
  const [addCell, setAddCell] = useState<{ employee: Employee; date: string } | null>(null);
  const [swapShift, setSwapShift] = useState<Shift | null>(null);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  const load = useCallback(async () => {
    try {
      const [r, e, s] = await Promise.all([
        api.get(`/rosters/week/${weekStart}`),
        api.get("/employees"),
        api.get("/swaps"),
      ]);
      setRoster(r.data.roster);
      setShifts(r.data.shifts);
      setEmployees(e.data);
      setSwaps(s.data);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setLoading(false);
    }
  }, [weekStart]);

  useEffect(() => {
    setLoading(true);
    setError("");
    load();
  }, [load]);

  // shift id -> "open" | "approved" for badges
  const swapFlag = useMemo(() => {
    const m = new Map<string, "open" | "approved">();
    for (const s of swaps) {
      const flag = s.status === "approved" ? "approved" : s.status === "pending_colleague" || s.status === "pending_manager" ? "open" : null;
      if (!flag) continue;
      for (const sh of [s.shift, s.targetShift]) if (sh && (flag === "open" || !m.has(sh._id))) m.set(sh._id, flag);
    }
    return m;
  }, [swaps]);

  async function run(fn: () => Promise<unknown>) {
    setError("");
    try {
      await fn();
      await load();
    } catch (err) {
      setError(errMsg(err));
    }
  }

  const createRoster = () => run(() => api.post("/rosters", { weekStart }));
  const setStatus = (status: "draft" | "published") => run(() => api.patch(`/rosters/${roster!._id}/status`, { status }));
  const removeShift = (s: Shift) => window.confirm("Delete this shift?") && run(() => api.delete(`/shifts/${s._id}`));

  function onDragStart(e: DragEvent, payload: object) {
    e.dataTransfer.setData("application/json", JSON.stringify(payload));
    e.dataTransfer.effectAllowed = "move";
  }
  function onDrop(e: DragEvent, emp: Employee, date: string) {
    e.preventDefault();
    setOver("");
    const raw = e.dataTransfer.getData("application/json");
    if (!raw || !roster) return;
    const p = JSON.parse(raw);
    if (p.type === "shift") {
      const s = shifts.find((x) => x._id === p.id);
      if (s && s.employee === emp._id && s.date === date) return;
      run(() => api.patch(`/shifts/${p.id}`, { employee: emp._id, date }));
    } else {
      run(() => api.post("/shifts", { roster: roster._id, employee: emp._id, date, startTime: p.start, endTime: p.end, label: p.label }));
    }
  }

  const hoursFor = (id: string) => shifts.filter((s) => s.employee === id).reduce((n, s) => n + shiftHours(s.startMin, s.endMin), 0);

  return (
    <div>
      <div className="page-head">
        <h2>Weekly roster</h2>
        <div className="week-nav">
          <button className="btn ghost" onClick={() => setWeekStart(addDays(weekStart, -7))}><ChevronLeft size={16} /></button>
          <strong>{prettyDate(weekStart)} – {prettyDate(addDays(weekStart, 6))}</strong>
          <button className="btn ghost" onClick={() => setWeekStart(addDays(weekStart, 7))}><ChevronRight size={16} /></button>
          <button className="btn ghost" onClick={() => setWeekStart(mondayOf(new Date()))}>Today</button>
        </div>
      </div>

      {error && <div className="alert error" onClick={() => setError("")}>{error}</div>}
      {loading ? (
        <div className="center">Loading roster…</div>
      ) : !roster ? (
        <div className="card empty">
          <p>{isManager ? "No roster exists for this week yet." : "No published roster for this week."}</p>
          {isManager && <button className="btn primary" onClick={createRoster}><Plus size={16} /> Create roster for this week</button>}
        </div>
      ) : (
        <>
          <div className="toolbar">
            <span className={`badge ${roster.status}`}>{roster.status}</span>
            {isManager && roster.status === "draft" && <button className="btn primary" onClick={() => setStatus("published")}><Send size={16} /> Publish to employees</button>}
            {isManager && roster.status === "published" && <button className="btn ghost" onClick={() => setStatus("draft")}>Move back to draft</button>}
          </div>

          {isManager && (
            <div className="palette">
              <span className="muted small">Drag a template onto a day, or drag existing shifts to reassign:</span>
              {TEMPLATES.map((t) => (
                <div key={t.label} className="tpl" draggable onDragStart={(e) => onDragStart(e, { type: "template", ...t })}>
                  <GripVertical size={14} /> {t.label} {t.start}–{t.end}
                </div>
              ))}
            </div>
          )}

          <div className="grid-wrap">
            <div className="grid">
              <div className="cell head">Employee</div>
              {days.map((d, i) => (
                <div key={d} className={`cell head ${d === todayStr() ? "today" : ""}`}>{DAY_NAMES[i]}<small>{d.slice(5)}</small></div>
              ))}
              <div className="cell head">Hours</div>

              {employees.map((emp) => {
                const hrs = hoursFor(emp._id);
                return (
                  <div className="contents" key={emp._id}>
                    <div className="cell who"><strong>{emp.name}</strong><small>{emp.position}</small></div>
                    {days.map((d) => {
                      const key = `${emp._id}|${d}`;
                      const cellShifts = shifts.filter((s) => s.employee === emp._id && s.date === d);
                      return (
                        <div
                          key={key}
                          className={`cell drop ${over === key ? "over" : ""}`}
                          onDragOver={(e) => { if (isManager) { e.preventDefault(); setOver(key); } }}
                          onDragLeave={() => setOver("")}
                          onDrop={(e) => isManager && onDrop(e, emp, d)}
                        >
                          {cellShifts.map((s) => {
                            const flag = swapFlag.get(s._id);
                            const mine = s.employee === user?._id;
                            const canSwap = mine && roster.status === "published" && s.date >= todayStr() && flag !== "open";
                            return (
                              <div
                                key={s._id}
                                className={`shift ${mine ? "mine" : ""} ${flag ?? ""}`}
                                draggable={isManager && flag !== "open"}
                                onDragStart={(e) => onDragStart(e, { type: "shift", id: s._id })}
                                title={flag === "open" ? "Has an open swap request" : undefined}
                              >
                                <b>{s.label}</b>
                                <span>{s.startTime}–{s.endTime}</span>
                                {flag === "open" && <em className="tag open">swap pending</em>}
                                {flag === "approved" && <em className="tag approved">swapped</em>}
                                <div className="shift-actions">
                                  {canSwap && <button title="Request swap" onClick={() => setSwapShift(s)}><Repeat size={13} /></button>}
                                  {isManager && flag !== "open" && <button title="Delete" onClick={() => removeShift(s)}><Trash2 size={13} /></button>}
                                </div>
                              </div>
                            );
                          })}
                          {isManager && <button className="add" title="Add shift" onClick={() => setAddCell({ employee: emp, date: d })}><Plus size={14} /></button>}
                        </div>
                      );
                    })}
                    <div className={`cell hours ${hrs > emp.weeklyHourLimit ? "ot" : ""}`}>{hrs.toFixed(1)}h<small>/ {emp.weeklyHourLimit}</small></div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {addCell && roster && (
        <ShiftModal rosterId={roster._id} employee={addCell.employee} date={addCell.date} onClose={() => setAddCell(null)} onDone={() => { setAddCell(null); load(); }} />
      )}
      {swapShift && user && (
        <SwapModal shift={swapShift} me={user} employees={employees} shifts={shifts} onClose={() => setSwapShift(null)} onDone={() => { setSwapShift(null); load(); }} />
      )}
    </div>
  );
}
