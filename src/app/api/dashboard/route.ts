import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, subDays, format } from "date-fns";

export async function GET() {
  const now = new Date();

  const [todayBills, weekBills, monthBills, yearBills, last30Days] = await Promise.all([
    prisma.bill.findMany({
      where: { date: { gte: startOfDay(now), lte: endOfDay(now) }, status: "PAID" },
      select: { grandTotal: true, totalGst: true },
    }),
    prisma.bill.findMany({
      where: { date: { gte: startOfWeek(now), lte: endOfWeek(now) }, status: "PAID" },
      select: { grandTotal: true },
    }),
    prisma.bill.findMany({
      where: { date: { gte: startOfMonth(now), lte: endOfMonth(now) }, status: "PAID" },
      select: { grandTotal: true },
    }),
    prisma.bill.findMany({
      where: { date: { gte: startOfYear(now), lte: endOfYear(now) }, status: "PAID" },
      select: { grandTotal: true },
    }),
    prisma.bill.findMany({
      where: { date: { gte: subDays(now, 29), lte: endOfDay(now) }, status: "PAID" },
      select: { grandTotal: true, date: true, totalGst: true },
    }),
  ]);

  const topProductsRaw = await prisma.billItem.groupBy({
    by: ["name"],
    where: {
      bill: {
        date: { gte: startOfMonth(now), lte: endOfMonth(now) },
        status: "PAID",
      },
    },
    _sum: { quantity: true, amount: true },
    orderBy: { _sum: { amount: "desc" } },
    take: 10,
  });

  const chartMap: Record<string, { revenue: number; bills: number }> = {};
  for (let i = 29; i >= 0; i--) {
    const d = format(subDays(now, i), "yyyy-MM-dd");
    chartMap[d] = { revenue: 0, bills: 0 };
  }
  for (const bill of last30Days) {
    const d = format(new Date(bill.date), "yyyy-MM-dd");
    if (chartMap[d]) {
      chartMap[d].revenue += bill.grandTotal;
      chartMap[d].bills += 1;
    }
  }

  const sum = (arr: { grandTotal: number }[]) => arr.reduce((a, b) => a + b.grandTotal, 0);
  const totalGstToday = todayBills.reduce((a, b) => a + b.totalGst, 0);
  const allBillsCount = todayBills.length + weekBills.length;

  return NextResponse.json({
    today: { revenue: sum(todayBills), bills: todayBills.length },
    week: { revenue: sum(weekBills), bills: weekBills.length },
    month: { revenue: sum(monthBills), bills: monthBills.length },
    year: { revenue: sum(yearBills), bills: yearBills.length },
    avgBillValue: allBillsCount > 0 ? sum([...todayBills, ...weekBills]) / allBillsCount : 0,
    totalGstToday,
    topProducts: topProductsRaw.map((p) => ({
      name: p.name,
      quantity: p._sum.quantity || 0,
      revenue: p._sum.amount || 0,
    })),
    revenueChart: Object.entries(chartMap).map(([date, data]) => ({ date, ...data })),
  });
}
