import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const categoryId = searchParams.get("categoryId");
  const active = searchParams.get("active");
  const search = searchParams.get("search");

  const products = await prisma.product.findMany({
    where: {
      ...(categoryId ? { categoryId } : {}),
      ...(active === "true" ? { isActive: true } : {}),
      ...(search ? { name: { contains: search } } : {}),
    },
    include: { category: { select: { id: true, name: true } } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return NextResponse.json(products);
}

export async function POST(req: NextRequest) {
  const role = req.headers.get("x-user-role");
  if (!["SUPER_ADMIN", "MANAGER"].includes(role || "")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const data = await req.json();
  const product = await prisma.product.create({
    data: {
      name: data.name,
      nameML: data.nameML,
      description: data.description,
      price: parseFloat(data.price),
      gstPercent: parseFloat(data.gstPercent || "5"),
      gstInclusive: data.gstInclusive ?? true,
      categoryId: data.categoryId || null,
      sku: data.sku || null,
      isActive: data.isActive ?? true,
      sortOrder: data.sortOrder || 0,
    },
    include: { category: true },
  });
  return NextResponse.json(product, { status: 201 });
}
