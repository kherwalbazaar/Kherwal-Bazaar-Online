import { NextRequest, NextResponse } from "next/server"

const ALLOWED_ADMINS = new Set(
  [
    "admin@kherwalbazaar.com",
    "admin@kherwalbazaar.in",
    "balakramtudu1993@gmail.com",
    process.env.NEXT_PUBLIC_ADMIN_EMAIL || "",
    process.env.ADMIN_EMAIL || "",
  ]
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
)

export function requireAdminRequest(req: NextRequest): NextResponse | null {
  const email = (req.headers.get("x-admin-email") || "").trim().toLowerCase()
  const authed = req.headers.get("x-admin-auth") === "1"

  if (!authed || !email || !ALLOWED_ADMINS.has(email)) {
    return NextResponse.json(
      { error: "Unauthorized: Admin authentication required." },
      { status: 401 }
    )
  }
  return null
}
