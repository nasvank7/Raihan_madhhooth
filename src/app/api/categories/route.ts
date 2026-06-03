import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const categories = await prisma.category.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return NextResponse.json(categories);
}

export async function POST(req: NextRequest) {
  const role = req.headers.get("x-user-role");
  if (!["SUPER_ADMIN", "MANAGER"].includes(role || "")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const data = await req.json();
  const category = await prisma.category.create({
    data: { name: data.name, description: data.description, sortOrder: data.sortOrder || 0 },
  });
  return NextResponse.json(category, { status: 201 });
}
