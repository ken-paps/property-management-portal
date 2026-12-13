import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  clearAuthCookies,
  REFRESH_COOKIE_NAME,
  safeUserSelect,
  setAuthCookies,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
    if (!refreshToken) {
      return NextResponse.json(
        { error: "Missing refresh token" },
        { status: 401 }
      );
    }

    const payload = await verifyRefreshToken(refreshToken);
    if (!payload) {
      const res = NextResponse.json(
        { error: "Invalid refresh token" },
        { status: 401 }
      );
      clearAuthCookies(res);
      return res;
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: safeUserSelect,
    });
    if (!user) {
      const res = NextResponse.json(
        { error: "User not found" },
        { status: 401 }
      );
      clearAuthCookies(res);
      return res;
    }

    const accessToken = await signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
    const newRefreshToken = await signRefreshToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    const response = NextResponse.json({ user });
    setAuthCookies(response, accessToken, newRefreshToken);
    return response;
  } catch (err) {
    console.error("Refresh error:", err);
    return NextResponse.json(
      { error: "Failed to refresh session" },
      { status: 500 }
    );
  }
}
