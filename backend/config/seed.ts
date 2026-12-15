import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "./config/db";
import { Employee } from "./models/Employee";
import { Roster } from "./models/Roster";
import { Shift } from "./models/Shift";
import { SwapRequest } from "./models/SwapRequest";
import { AuditLog } from "./models/AuditLog";
import { addDays, todayStr, toMinutes } from "./utils/time";

async function seed() {
  await connectDB();
  await Promise.all([Employee.deleteMany({}), Roster.deleteMany({}), Shift.deleteMany({}), SwapRequest.deleteMany({}), AuditLog.deleteMany({})]);

  const mgrHash = await bcrypt.hash("Manager@123", 10);
  const empHash = await bcrypt.hash("Employee@123", 10);
  const manager = await Employee.create({ name: "Meera Manager", email: "manager@shiftplanner.com", passwordHash: mgrHash, role: "manager", position: "Store Manager" });
  const staff = await Employee.insertMany(
    ["Alice", "Bob", "Carol", "Dave"].map((n, i) => ({
      name: n,
      email: `${n.toLowerCase()}@shiftplanner.com`,
      passwordHash: empHash,
      role: "employee",
      position: i % 2 ? "Cashier" : "Floor Staff",
      weeklyHourLimit: 40,
    }))
  );

  const dow = (new Date().getUTCDay() + 6) % 7;
  const weekStart = addDays(todayStr(), -dow);
  const roster = await Roster.create({ name: `Week of ${weekStart}`, weekStart, status: "published", createdBy: manager.id });

  const mk = (emp: any, date: string, startTime: string, endTime: string, label: string) => ({
    roster: roster.id, employee: emp.id, date, startTime, endTime, label,
    startMin: toMinutes(startTime), endMin: toMinutes(endTime),
  });
  const shifts: any[] = [];
  for (let i = 0; i < 6; i++) {
    const date = addDays(weekStart, i);
    shifts.push(mk(staff[i % 4], date, "06:00", "14:00", "Morning"));
    shifts.push(mk(staff[(i + 1) % 4], date, "14:00", "22:00", "Evening"));
  }
  const created = await Shift.insertMany(shifts);

  // Sample open request: Alice (Fri morning) asks Bob to take her shift
  const fri = created.find((s) => s.date === addDays(weekStart, 4) && s.label === "Morning")!;
  await SwapRequest.create({ shift: fri.id, requester: fri.employee, colleague: staff[1].id, reason: "Doctor appointment", status: "pending_colleague" });

  console.log("Seeded. Logins:");
  console.log("  manager@shiftplanner.com / Manager@123");
  console.log("  alice|bob|carol|dave@shiftplanner.com / Employee@123");
  await mongoose.disconnect();
}

seed().catch(async (e) => {
  console.error(e);
  await mongoose.disconnect();
  process.exit(1);
});
