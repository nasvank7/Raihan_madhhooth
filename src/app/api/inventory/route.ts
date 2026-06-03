import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const items = await prisma.inventoryItem.findMany({
    include: {
      product: { select: { id: true, name: true, category: { select: { name: true } } } },
      transactions: { orderBy: { createdAt: "desc" }, take: 5 },
    },
    orderBy: { product: { name: "asc" } },
  });
  return NextResponse.json(items);
}

export async function POST(req: NextRequest) {
  const data = await req.json();
  const userId = req.headers.get("x-user-id");

  const item = await prisma.inventoryItem.findUnique({ where: { productId: data.productId } });
  if (!item) return NextResponse.json({ error: "Item not found" }, { status: 404 });

  const newStock =
    data.type === "IN"
      ? item.currentStock + data.quantity
      : data.type === "OUT"
      ? item.currentStock - data.quantity
      : data.quantity;

  const [updated] = await prisma.$transaction([
    prisma.inventoryItem.update({
      where: { id: item.id },
      data: { currentStock: newStock },
    }),
    prisma.inventoryTransaction.create({
      data: {
        inventoryItemId: item.id,
        type: data.type,
        quantity: data.quantity,
        previousStock: item.currentStock,
        newStock,
        reason: data.reason || null,
        createdBy: userId,
      },
    }),
  ]);

  return NextResponse.json(updated);
}
