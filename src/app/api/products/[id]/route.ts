import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: { category: true },
  });
  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(product);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const role = req.headers.get("x-user-role");
  if (!["SUPER_ADMIN", "MANAGER"].includes(role || "")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const data = await req.json();
  const product = await prisma.product.update({
    where: { id },
    data: {
      name: data.name,
      nameML: data.nameML,
      description: data.description,
      price: parseFloat(data.price),
      gstPercent: parseFloat(data.gstPercent),
      gstInclusive: data.gstInclusive,
      categoryId: data.categoryId || null,
      sku: data.sku || null,
      isActive: data.isActive,
      sortOrder: data.sortOrder || 0,
    },
    include: { category: true },
  });
  return NextResponse.json(product);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const role = req.headers.get("x-user-role");
  if (role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  await prisma.product.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
