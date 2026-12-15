export type Role = "manager" | "employee";
export interface Employee {
  _id: string;
  name: string;
  email: string;
  role: Role;
  position: string;
  weeklyHourLimit: number;
  active: boolean;
}
export interface Roster {
  _id: string;
  name: string;
  weekStart: string;
  status: "draft" | "published";
}
export interface Shift {
  _id: string;
  roster: string;
  employee: string;
  date: string;
  startTime: string;
  endTime: string;
  startMin: number;
  endMin: number;
  label: string;
}
export type SwapStatus = "pending_colleague" | "declined" | "pending_manager" | "approved" | "rejected" | "cancelled";
export interface Swap {
  _id: string;
  shift: Shift;
  targetShift?: Shift | null;
  requester: Employee;
  colleague: Employee;
  reason?: string;
  status: SwapStatus;
  managerNote?: string;
  createdAt: string;
}
export interface HoursRow {
  employeeId: string;
  name: string;
  position: string;
  shifts: number;
  hours: number;
  limit: number;
  overtime: number;
}
export interface AuditEntry {
  _id: string;
  actorName?: string;
  action: string;
  entity: string;
  createdAt: string;
}
