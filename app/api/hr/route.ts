import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const branchId = searchParams.get("branchId");
    const monthKey = searchParams.get("monthKey") || new Date().toISOString().slice(0, 7);
    const dateKey = searchParams.get("dateKey") || new Date().toISOString().slice(0, 10);

    const where: any = {};
    if (branchId && branchId !== "ALL") where.branchId = branchId;

    const employees = await prisma.employee.findMany({
      where,
      include: {
        branch: { select: { id: true, nameAr: true } },
        attendances: { where: { dateKey }, take: 1 },
        adjustments: { where: { monthKey } },
        payrolls: { where: { monthKey }, take: 1 },
      },
      orderBy: { createdAt: "asc" },
    });

    const summary = employees.map((emp) => {
      const totalBonuses = emp.adjustments
        .filter((a) => a.type === "BONUS")
        .reduce((s, a) => s + a.amount, 0);
      const totalDeductions = emp.adjustments
        .filter((a) => a.type === "DEDUCTION")
        .reduce((s, a) => s + a.amount, 0);
      const totalAdvances = emp.adjustments
        .filter((a) => a.type === "ADVANCE")
        .reduce((s, a) => s + a.amount, 0);
      const netPayable = Math.max(0, emp.baseSalary + totalBonuses - totalDeductions - totalAdvances);

      return {
        ...emp,
        todayAttendance: emp.attendances[0] || null,
        monthPayroll: {
          monthKey,
          baseSalary: emp.baseSalary,
          totalBonuses,
          totalDeductions,
          totalAdvances,
          netPayable,
          status: emp.payrolls[0]?.status || "DRAFT",
          paidAt: emp.payrolls[0]?.paidAt || null,
        },
      };
    });

    return NextResponse.json({ success: true, employees: summary, monthKey, dateKey });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body;

    // 1. Add Employee
    if (action === "ADD_EMPLOYEE") {
      const { branchId, name, phone, jobTitle, baseSalary, shiftType } = body;
      if (!branchId || !name || !jobTitle) {
        return NextResponse.json({ success: false, error: "الفرع والاسم والوظيفة مطلوبون" }, { status: 400 });
      }
      const count = await prisma.employee.count();
      const emp = await prisma.employee.create({
        data: {
          branchId,
          empCode: `EMP-${101 + count}`,
          name: name.trim(),
          phone: phone || null,
          jobTitle,
          baseSalary: parseFloat(baseSalary || "6000"),
          shiftType: shiftType || "مسائي",
        },
      });
      return NextResponse.json({ success: true, employee: emp });
    }

    // 2. Log Attendance (Present / Late / Absent / Checkout)
    if (action === "LOG_ATTENDANCE") {
      const { employeeId, branchId, dateKey, status, checkInTime, checkOutTime, notes } = body;
      const dKey = dateKey || new Date().toISOString().slice(0, 10);
      const nowTime = new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });

      const log = await prisma.attendanceLog.upsert({
        where: { employeeId_dateKey: { employeeId, dateKey: dKey } },
        update: {
          status: status || "PRESENT",
          ...(checkOutTime !== undefined ? { checkOutTime } : {}),
          ...(notes !== undefined && { notes }),
        },
        create: {
          employeeId,
          branchId,
          dateKey: dKey,
          status: status || "PRESENT",
          checkInTime: checkInTime || (status === "ABSENT" ? null : nowTime),
          notes: notes || null,
        },
      });
      return NextResponse.json({ success: true, log });
    }

    // 3. Add Bonus / Deduction / Advance
    if (action === "ADD_ADJUSTMENT") {
      const { employeeId, branchId, monthKey, type, amount, reason, recordedBy } = body;
      if (!employeeId || !amount || !reason) {
        return NextResponse.json({ success: false, error: "بيانات الحافز/الخصم غير مكتملة" }, { status: 400 });
      }
      const adj = await prisma.payrollAdjustment.create({
        data: {
          employeeId,
          branchId,
          monthKey: monthKey || new Date().toISOString().slice(0, 7),
          type: type || "BONUS",
          amount: parseFloat(amount),
          reason: reason.trim(),
          recordedBy: recordedBy || "المدير",
        },
      });
      return NextResponse.json({ success: true, adjustment: adj });
    }

    // 4. Approve & Pay Monthly Salary -> Logs into Branch Expense automatically!
    if (action === "PAY_SALARY") {
      const { employeeId, monthKey, paidBy } = body;
      const mKey = monthKey || new Date().toISOString().slice(0, 7);
      const emp = await prisma.employee.findUnique({
        where: { id: employeeId },
        include: { adjustments: { where: { monthKey: mKey } } },
      });
      if (!emp) return NextResponse.json({ success: false, error: "الموظف غير موجود" }, { status: 404 });

      const totalBonuses = emp.adjustments.filter((a) => a.type === "BONUS").reduce((s, a) => s + a.amount, 0);
      const totalDeductions = emp.adjustments.filter((a) => a.type === "DEDUCTION").reduce((s, a) => s + a.amount, 0);
      const totalAdvances = emp.adjustments.filter((a) => a.type === "ADVANCE").reduce((s, a) => s + a.amount, 0);
      const netPayable = Math.max(0, emp.baseSalary + totalBonuses - totalDeductions - totalAdvances);

      const record = await prisma.payrollRecord.upsert({
        where: { employeeId_monthKey: { employeeId, monthKey: mKey } },
        update: {
          baseSalary: emp.baseSalary,
          totalBonuses,
          totalDeductions,
          totalAdvances,
          netPayable,
          status: "PAID",
          paidBy: paidBy || "المحاسب",
          paidAt: new Date(),
        },
        create: {
          employeeId,
          branchId: emp.branchId,
          monthKey: mKey,
          baseSalary: emp.baseSalary,
          totalBonuses,
          totalDeductions,
          totalAdvances,
          netPayable,
          status: "PAID",
          paidBy: paidBy || "المحاسب",
          paidAt: new Date(),
        },
      });

      if (netPayable > 0) {
        await prisma.expense.create({
          data: {
            branchId: emp.branchId,
            title: `صرف راتب شهر ${mKey}: ${emp.name} (${emp.jobTitle})`,
            category: "SALARY",
            amount: netPayable,
            recordedBy: paidBy || "المحاسب",
            notes: `أساسي ${emp.baseSalary} + حوافز ${totalBonuses} - خصم/سلف ${totalDeductions + totalAdvances}`,
          },
        });
      }

      return NextResponse.json({ success: true, record });
    }

    return NextResponse.json({ success: false, error: "إجراء غير معروف" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
