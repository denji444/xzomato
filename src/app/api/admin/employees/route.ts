import { NextResponse } from "next/server";
import { requireAdminResponse } from "@/lib/admin-auth";
import { connectToDatabase } from "@/lib/mongodb";
import Employee from "@/models/Employee";

const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const body = await request.json().catch(() => null) as {
    name?: string; email?: string; phone?: string; position?: string; notes?: string;
  } | null;
  if (!body || typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 80
    || typeof body.phone !== "string" || !body.phone.trim() || body.phone.trim().length > 40
    || typeof body.position !== "string" || !body.position.trim() || body.position.trim().length > 60
    || (body.email !== undefined && body.email !== "" && (typeof body.email !== "string" || !validEmail.test(body.email.trim())))
    || (body.notes !== undefined && (typeof body.notes !== "string" || body.notes.length > 500))) {
    return NextResponse.json({ error: "Enter a name, phone, position, and valid optional email/notes." }, { status: 400 });
  }
  try {
    await connectToDatabase();
    const employee = await Employee.create({
      name: body.name.trim(), phone: body.phone.trim(), position: body.position.trim(),
      email: body.email?.trim().toLowerCase() || undefined, notes: body.notes?.trim() || "",
      isActive: true,
    });
    return NextResponse.json({ id: String(employee._id) }, { status: 201 });
  } catch (error) {
    console.error("Employee profile creation failed:", error);
    return NextResponse.json({ error: "Could not create this employee profile." }, { status: 503 });
  }
}
