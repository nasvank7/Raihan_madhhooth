import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { startOfDay, endOfDay, parseISO } from "date-fns";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from") || new Date().toISOString().slice(0, 10);
  const to = searchParams.get("to") || new Date().toISOString().slice(0, 10);

  const fromDate = startOfDay(parseISO(from));
  const toDate = endOfDay(parseISO(to));

  const [bills, productSales, paymentSales] = await Promise.all([
    prisma.bill.findMany({
      where: { date: { gte: fromDate, lte: toDate } },
      include: { items: true, cashier: { select: { name: true } } },
      orderBy: { date: "desc" },
    }),
    prisma.billItem.groupBy({
      by: ["name"],
      where: { bill: { date: { gte: fromDate, lte: toDate }, status: "PAID" } },
      _sum: { quantity: true, amount: true, gstAmount: true },
      orderBy: { _sum: { amount: "desc" } },
    }),
    prisma.bill.groupBy({
      by: ["paymentMethod"],
      where: { date: { gte: fromDate, lte: toDate }, status: "PAID" },
      _sum: { grandTotal: true },
      _count: true,
    }),
  ]);

  const paid = bills.filter((b) => b.status === "PAID");
  const cancelled = bills.filter((b) => b.status === "CANCELLED");

  return NextResponse.json({
    summary: {
      totalRevenue: paid.reduce((a, b) => a + b.grandTotal, 0),
      totalGst: paid.reduce((a, b) => a + b.totalGst, 0),
      totalBills: paid.length,
      cancelledBills: cancelled.length,
      totalDiscount: paid.reduce((a, b) => a + b.discountAmount, 0),
    },
    productSales: productSales.map((p) => ({
      name: p.name,
      quantity: p._sum.quantity || 0,
      amount: p._sum.amount || 0,
      gst: p._sum.gstAmount || 0,
    })),
    paymentSales: paymentSales.map((p) => ({
      method: p.paymentMethod,
      amount: p._sum.grandTotal || 0,
      count: p._count,
    })),
    bills,
  });
}
