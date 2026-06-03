import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const bill = await prisma.bill.findUnique({
    where: { id },
    include: {
      cashier: { select: { name: true } },
      items: true,
      customer: true,
    },
  });
  if (!bill) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(bill);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await req.json();
  const userId = req.headers.get("x-user-id")!;
  const role = req.headers.get("x-user-role") || "CASHIER";

  const existing = await prisma.bill.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Bill not found" }, { status: 404 });

  // Status-only change (cancel/refund)
  if (data.action === "STATUS") {
    const bill = await prisma.bill.update({
      where: { id },
      data: { status: data.status, notes: data.notes },
    });
    await prisma.activityLog.create({
      data: { userId, action: `${data.status}_BILL`, entity: "Bill", entityId: id, details: data.notes },
    });
    return NextResponse.json(bill);
  }

  // Field edit — requires a reason
  if (data.action === "EDIT") {
    if (!data.reason?.trim()) {
      return NextResponse.json({ error: "Edit reason is required" }, { status: 400 });
    }

    // Cashiers: can only edit same-day bills they created
    if (role === "CASHIER") {
      if (existing.cashierId !== userId) {
        return NextResponse.json({ error: "You can only edit your own bills" }, { status: 403 });
      }
      const billDate = new Date(existing.date);
      const today = new Date();
      const sameDay =
        billDate.getFullYear() === today.getFullYear() &&
        billDate.getMonth() === today.getMonth() &&
        billDate.getDate() === today.getDate();
      if (!sameDay) {
        return NextResponse.json({ error: "Cashiers can only edit today's bills" }, { status: 403 });
      }
    }

    // Fields any role can edit: customer info, payment method, notes
    type UpdateData = {
      customerName?: string | null;
      customerMobile?: string | null;
      paymentMethod?: string;
      cashAmount?: number;
      upiAmount?: number;
      cardAmount?: number;
      upiRef?: string | null;
      cardRef?: string | null;
      notes?: string | null;
    };

    const updateData: UpdateData = {
      customerName: data.customerName ?? existing.customerName,
      customerMobile: data.customerMobile ?? existing.customerMobile,
      paymentMethod: data.paymentMethod ?? existing.paymentMethod,
      cashAmount: data.cashAmount ?? existing.cashAmount,
      upiAmount: data.upiAmount ?? existing.upiAmount,
      cardAmount: data.cardAmount ?? existing.cardAmount,
      upiRef: data.upiRef ?? existing.upiRef,
      cardRef: data.cardRef ?? existing.cardRef,
      notes: data.notes ?? existing.notes,
    };

    const bill = await prisma.bill.update({ where: { id }, data: updateData });

    await prisma.activityLog.create({
      data: {
        userId,
        action: "EDIT_BILL",
        entity: "Bill",
        entityId: id,
        details: `Reason: ${data.reason} | Changes: ${JSON.stringify(updateData)}`,
      },
    });

    return NextResponse.json(bill);
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
