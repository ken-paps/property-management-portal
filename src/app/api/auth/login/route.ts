import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  setAuthCookies,
  signAccessToken,
  signRefreshToken,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const userRecord = await prisma.user.findUnique({ where: { email } });
    if (!userRecord) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(password, userRecord.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const accessToken = await signAccessToken({
      sub: userRecord.id,
      email: userRecord.email,
      role: userRecord.role,
    });
    const refreshToken = await signRefreshToken({
      sub: userRecord.id,
      email: userRecord.email,
      role: userRecord.role,
    });

    const { passwordHash: _removed, ...user } = userRecord;
    void _removed;

    const response = NextResponse.json({ user }, { status: 200 });
    setAuthCookies(response, accessToken, refreshToken);
    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Failed to sign in" }, { status: 500 });
  }
}
