import { FormEvent, useCallback, useEffect, useState } from "react";
import { UserPlus } from "lucide-react";
import { api, errMsg } from "../api";
import { useAuth } from "../auth";
import { Employee } from "../types";

export default function EmployeesPage() {
  const { user } = useAuth();
  const [list, setList] = useState<Employee[]>([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "", position: "Staff", role: "employee", weeklyHourLimit: 40 });

  const load = useCallback(async () => {
    try {
      setList((await api.get("/employees?includeInactive=true")).data);
    } catch (e) {
      setError(errMsg(e));
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function create(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/employees", form);
      setForm({ ...form, name: "", email: "", password: "" });
      load();
    } catch (err) {
      setError(errMsg(err));
    }
  }
  async function toggle(emp: Employee) {
    setError("");
    try {
      await api.patch(`/employees/${emp._id}`, { active: !emp.active });
      load();
    } catch (err) {
      setError(errMsg(err));
    }
  }
  const set = (k: string, v: string | number) => setForm({ ...form, [k]: v });

  return (
    <div>
      <div className="page-head"><h2>Employees</h2></div>
      {error && <div className="alert error" onClick={() => setError("")}>{error}</div>}
      <form className="card form-inline" onSubmit={create}>
        <input placeholder="Name" value={form.name} onChange={(e) => set("name", e.target.value)} required />
        <input type="email" placeholder="Email" value={form.email} onChange={(e) => set("email", e.target.value)} required />
        <input type="password" placeholder="Temp password (6+)" value={form.password} onChange={(e) => set("password", e.target.value)} required minLength={6} />
        <input placeholder="Position" value={form.position} onChange={(e) => set("position", e.target.value)} />
        <select value={form.role} onChange={(e) => set("role", e.target.value)}>
          <option value="employee">Employee</option>
          <option value="manager">Manager</option>
        </select>
        <input type="number" min={1} max={80} title="Weekly hour limit" value={form.weeklyHourLimit} onChange={(e) => set("weeklyHourLimit", Number(e.target.value))} />
        <button className="btn primary"><UserPlus size={16} /> Add</button>
      </form>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Position</th><th>Role</th><th>Weekly limit</th><th>Status</th><th /></tr></thead>
          <tbody>
            {list.map((e) => (
              <tr key={e._id} className={e.active ? "" : "inactive"}>
                <td>{e.name}</td><td>{e.email}</td><td>{e.position}</td><td>{e.role}</td><td>{e.weeklyHourLimit}h</td>
                <td>{e.active ? "Active" : "Inactive"}</td>
                <td>{e._id !== user?._id && <button className="btn ghost" onClick={() => toggle(e)}>{e.active ? "Deactivate" : "Activate"}</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
