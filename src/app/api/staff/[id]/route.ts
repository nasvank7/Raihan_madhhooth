import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { GRANTABLE } from "@/lib/permissions";
import type { Permission } from "@/lib/permissions";

function isSuperAdmin(req: NextRequest) {
  return req.headers.get("x-user-role") === "SUPER_ADMIN";
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSuperAdmin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, role: true, phone: true, isActive: true, permissions: true, createdAt: true },
  });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(user);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSuperAdmin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const actorId = req.headers.get("x-user-id")!;
  const data = await req.json();

  // Prevent demoting or deactivating yourself
  if (id === actorId && (data.isActive === false || data.role)) {
    return NextResponse.json({ error: "Cannot modify your own role or status" }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) return NextResponse.json({ error: "User not found" }, { status: 404 });

  // Validate permissions — only allow known grantable keys
  let permissionsJson = target.permissions;
  if (Array.isArray(data.permissions)) {
    const valid = GRANTABLE.map((p) => p.key);
    const cleaned = (data.permissions as string[]).filter((p) => valid.includes(p as Permission));
    permissionsJson = cleaned.length ? JSON.stringify(cleaned) : "";
  }

  type UpdateFields = {
    name?: string;
    phone?: string | null;
    role?: string;
    isActive?: boolean;
    permissions?: string;
    password?: string;
  };

  const updates: UpdateFields = {};
  if (data.name !== undefined) updates.name = data.name;
  if (data.phone !== undefined) updates.phone = data.phone || null;
  if (data.role !== undefined && target.role !== "SUPER_ADMIN") updates.role = data.role;
  if (data.isActive !== undefined) updates.isActive = data.isActive;
  if (Array.isArray(data.permissions)) updates.permissions = permissionsJson;
  if (data.newPassword) updates.password = await bcrypt.hash(data.newPassword, 10);

  const user = await prisma.user.update({
    where: { id },
    data: updates,
    select: { id: true, name: true, email: true, role: true, phone: true, isActive: true, permissions: true },
  });

  await prisma.activityLog.create({
    data: {
      userId: actorId,
      action: "UPDATE_STAFF",
      entity: "User",
      entityId: id,
      details: `Updated: ${Object.keys(updates).join(", ")}`,
    },
  });

  return NextResponse.json(user);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSuperAdmin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const actorId = req.headers.get("x-user-id")!;

  if (id === actorId) return NextResponse.json({ error: "Cannot delete yourself" }, { status: 400 });

  await prisma.user.update({ where: { id }, data: { isActive: false } });

  await prisma.activityLog.create({
    data: { userId: actorId, action: "DEACTIVATE_STAFF", entity: "User", entityId: id },
  });

  return NextResponse.json({ success: true });
}
