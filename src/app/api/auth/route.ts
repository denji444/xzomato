import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import User from "@/models/User";
import { connectToDatabase } from "@/lib/mongodb";
import { clearSession, createSession } from "@/lib/auth";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { name?: string; email?: string; password?: string; action?: string } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
    return NextResponse.json({ error: "Enter a valid email and a password of at least 8 characters." }, { status: 400 });
  }
  try {
    await connectToDatabase();
    if (body?.action === "signup") {
      if (typeof body.name !== "string" || !body.name.trim()) return NextResponse.json({ error: "Name is required." }, { status: 400 });
      if (await User.exists({ email })) return NextResponse.json({ error: "An account with that email already exists." }, { status: 409 });
      const user = await User.create({ name: body.name.trim(), email, passwordHash: await bcrypt.hash(password, 12), role: "customer" });
      await createSession({ id: String(user._id), email, role: user.role });
      return NextResponse.json({ id: String(user._id), name: user.name, email, role: user.role });
    }
    const user = await User.findOne({ email });
    if (!user || user.isActive === false || !(await bcrypt.compare(password, user.passwordHash))) return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    await createSession({ id: String(user._id), email, role: user.role });
    return NextResponse.json({ id: String(user._id), name: user.name, email, role: user.role });
  } catch (error) {
    console.error("Authentication request failed:", error);
    return NextResponse.json({ error: "Could not connect to MongoDB. Check MONGODB_URI and try again." }, { status: 503 });
  }
}

export async function DELETE() {
  await clearSession();
  return NextResponse.json({ ok: true });
}
