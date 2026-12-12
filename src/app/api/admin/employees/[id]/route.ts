import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { requireAdminResponse } from "@/lib/admin-auth";
import { connectToDatabase } from "@/lib/mongodb";
import Employee from "@/models/Employee";

const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Employee profile not found." }, { status: 404 });
  const body = await request.json().catch(() => null) as {
    name?: string; email?: string; phone?: string; position?: string; notes?: string; isActive?: boolean;
  } | null;
  if (!body || !Object.keys(body).length
    || (body.name !== undefined && (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 80))
    || (body.phone !== undefined && (typeof body.phone !== "string" || !body.phone.trim() || body.phone.trim().length > 40))
    || (body.position !== undefined && (typeof body.position !== "string" || !body.position.trim() || body.position.trim().length > 60))
    || (body.email !== undefined && body.email !== "" && (typeof body.email !== "string" || !validEmail.test(body.email.trim())))
    || (body.notes !== undefined && (typeof body.notes !== "string" || body.notes.length > 500))
    || (body.isActive !== undefined && typeof body.isActive !== "boolean")) {
    return NextResponse.json({ error: "Enter valid employee profile details." }, { status: 400 });
  }
  const updates: Record<string, unknown> = { ...body };
  if (body.name !== undefined) updates.name = body.name.trim();
  if (body.phone !== undefined) updates.phone = body.phone.trim();
  if (body.position !== undefined) updates.position = body.position.trim();
  if (body.email !== undefined) updates.email = body.email.trim().toLowerCase() || undefined;
  if (body.notes !== undefined) updates.notes = body.notes.trim();
  try {
    await connectToDatabase();
    const employee = await Employee.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
    if (!employee) return NextResponse.json({ error: "Employee profile not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Employee profile update failed:", error);
    return NextResponse.json({ error: "Could not update this employee profile." }, { status: 503 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: "Employee profile not found." }, { status: 404 });
  try {
    await connectToDatabase();
    const employee = await Employee.findByIdAndUpdate(id, { isActive: false });
    if (!employee) return NextResponse.json({ error: "Employee profile not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Employee profile archive failed:", error);
    return NextResponse.json({ error: "Could not archive this employee profile." }, { status: 503 });
  }
}
