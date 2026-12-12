import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { Types } from "mongoose";
import User from "@/models/User";
import { connectToDatabase } from "@/lib/mongodb";

const cookieName = "xzomato_session";
function secret() {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error("JWT_SECRET is required.");
  return new TextEncoder().encode(value);
}

export async function createSession(user: { id: string; email: string; role: string }) {
  const token = await new SignJWT(user).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(secret());
  (await cookies()).set(cookieName, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7 });
}

export async function currentUser() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  let id: string;
  let email: string;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (typeof payload.id !== "string" || typeof payload.email !== "string" || typeof payload.role !== "string") return null;
    id = payload.id;
    email = payload.email;
  } catch {
    return null;
  }
  if (!Types.ObjectId.isValid(id)) return null;
  await connectToDatabase();
  const user = await User.findById(id).select("email role isActive").lean();
  if (!user || user.isActive === false || user.email !== email) return null;
  return { id: String(user._id), email: user.email, role: user.role };
}

export async function clearSession() {
  (await cookies()).delete(cookieName);
}
