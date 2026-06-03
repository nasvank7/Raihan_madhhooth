import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || "";
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");

  const where = search
    ? {
        OR: [
          { name: { contains: search } },
          { mobile: { contains: search } },
        ],
      }
    : {};

  const [customers, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      orderBy: { totalSpending: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.customer.count({ where }),
  ]);

  return NextResponse.json({ customers, total });
}

export async function POST(req: NextRequest) {
  const data = await req.json();
  const customer = await prisma.customer.create({
    data: {
      name: data.name,
      mobile: data.mobile || null,
      address: data.address || null,
      email: data.email || null,
    },
  });
  return NextResponse.json(customer, { status: 201 });
}
