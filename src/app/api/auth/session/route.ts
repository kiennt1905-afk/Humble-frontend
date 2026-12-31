import { NextRequest, NextResponse } from "next/server";

interface JwtPayload {
  userId?: string;
  deviceId?: string;
  fullName?: string;
  email?: string;
  role?: string;
  exp?: number;
}

function decodeJwtPayload(token: string): JwtPayload | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "="
    );
    const json = Buffer.from(padded, "base64").toString("utf8");
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const accessToken = request.cookies.get("accessToken")?.value;
  if (!accessToken) {
    return NextResponse.json(
      { authenticated: false },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const payload = decodeJwtPayload(accessToken);
  if (!payload || !payload.role) {
    return NextResponse.json(
      { authenticated: false },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  if (typeof payload.exp === "number" && payload.exp * 1000 < Date.now()) {
    return NextResponse.json(
      { authenticated: false, expired: true },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      authenticated: true,
      userId: payload.userId ?? null,
      deviceId: payload.deviceId ?? null,
      fullName: payload.fullName ?? null,
      email: payload.email ?? null,
      role: payload.role,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
