import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { format } from "date-fns";

async function getNextBillNumber(prefix: string): Promise<string> {
  const today = format(new Date(), "yyyyMMdd");
  const dateKey = format(new Date(), "yyyy-MM-dd");

  const counter = await prisma.dailyCounter.upsert({
    where: { date: dateKey },
    update: { counter: { increment: 1 } },
    create: { date: dateKey, counter: 1 },
  });

  return `${prefix}${today}${String(counter.counter).padStart(3, "0")}`;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const search = searchParams.get("search") || "";
  const status = searchParams.get("status") || "";
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (from || to) {
    where.date = {};
    if (from) (where.date as Record<string, unknown>).gte = new Date(from);
    if (to) {
      const toDate = new Date(to);
      toDate.setHours(23, 59, 59, 999);
      (where.date as Record<string, unknown>).lte = toDate;
    }
  }
  if (search) {
    where.OR = [
      { billNumber: { contains: search } },
      { customerName: { contains: search } },
      { customerMobile: { contains: search } },
    ];
  }

  const [bills, total] = await Promise.all([
    prisma.bill.findMany({
      where,
      include: {
        cashier: { select: { name: true } },
        items: true,
      },
      orderBy: { date: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.bill.count({ where }),
  ]);

  return NextResponse.json({ bills, total, page, limit });
}

export async function POST(req: NextRequest) {
  const cashierId = req.headers.get("x-user-id")!;
  const cashierName = req.headers.get("x-user-name")!;

  try {
    const data = await req.json();

    const settingPrefix = await prisma.settings.findUnique({ where: { key: "bill_prefix" } });
    const prefix = settingPrefix?.value || "RR";
    const billNumber = await getNextBillNumber(prefix);

    // Get or create token number
    const dateKey = format(new Date(), "yyyy-MM-dd");
    const tokenCounter = await prisma.dailyCounter.upsert({
      where: { date: `token_${dateKey}` },
      update: { counter: { increment: 1 } },
      create: { date: `token_${dateKey}`, counter: 1 },
    });

    const bill = await prisma.bill.create({
      data: {
        billNumber,
        cashierId,
        customerName: data.customerName || null,
        customerMobile: data.customerMobile || null,
        customerId: data.customerId || null,
        subtotal: data.subtotal,
        discountType: data.discountType || null,
        discountValue: data.discountValue || 0,
        discountAmount: data.discountAmount || 0,
        cgst: data.cgst || 0,
        sgst: data.sgst || 0,
        totalGst: data.totalGst || 0,
        roundOff: data.roundOff || 0,
        grandTotal: data.grandTotal,
        paymentMethod: data.paymentMethod || "CASH",
        cashAmount: data.cashAmount || 0,
        upiAmount: data.upiAmount || 0,
        cardAmount: data.cardAmount || 0,
        upiRef: data.upiRef || null,
        cardRef: data.cardRef || null,
        tokenNumber: tokenCounter.counter,
        items: {
          create: data.items.map((item: {
            productId?: string;
            name: string;
            quantity: number;
            rate: number;
            amount: number;
            gstPercent: number;
            gstAmount: number;
            cgst: number;
            sgst: number;
          }) => ({
            productId: item.productId || null,
            name: item.name,
            quantity: item.quantity,
            rate: item.rate,
            amount: item.amount,
            gstPercent: item.gstPercent || 0,
            gstAmount: item.gstAmount || 0,
            cgst: item.cgst || 0,
            sgst: item.sgst || 0,
          })),
        },
      },
      include: {
        cashier: { select: { name: true } },
        items: true,
        customer: true,
      },
    });

    // Update customer stats if linked
    if (data.customerId) {
      await prisma.customer.update({
        where: { id: data.customerId },
        data: {
          totalOrders: { increment: 1 },
          totalSpending: { increment: data.grandTotal },
          loyaltyPoints: { increment: Math.floor(data.grandTotal / 10) },
        },
      });
    }

    await prisma.activityLog.create({
      data: {
        userId: cashierId,
        action: "CREATE_BILL",
        entity: "Bill",
        entityId: bill.id,
        details: `Bill ${billNumber} for ₹${data.grandTotal} by ${cashierName}`,
      },
    });

    return NextResponse.json(bill, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create bill" }, { status: 500 });
  }
}
