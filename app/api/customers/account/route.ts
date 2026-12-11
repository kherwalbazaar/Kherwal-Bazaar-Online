import { NextRequest, NextResponse } from "next/server"
import {
  clearCustomerAddresses,
  deleteCustomerProfile,
} from "@/lib/server/commerceStore"
import {
  resolveScopedIdentity,
  verifyAuthenticatedCustomer,
} from "@/lib/server/customerAuth"
import { deleteSupabaseAuthUser } from "@/lib/server/externalDbSync"

export const dynamic = "force-dynamic"
export const revalidate = 0
export const fetchCache = "force-no-store"

export async function POST(request: NextRequest) {
  const auth = await verifyAuthenticatedCustomer(request)
  if (!auth) {
    return NextResponse.json(
      { error: "Unauthorized: Valid customer session required." },
      { status: 401 }
    )
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      action?: string
    }
    if (body.action !== "clear_addresses") {
      return NextResponse.json(
        { error: "Unsupported account action." },
        { status: 400 }
      )
    }

    const identity = await resolveScopedIdentity(auth)
    const result = await clearCustomerAddresses(identity)
    if (!result.ok || !result.supabaseOk) {
      return NextResponse.json(
        {
          ok: false,
          error:
            result.supabaseError ||
            "Failed to remove saved addresses from database.",
        },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { ok: true, updatedCount: result.updatedCount },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      }
    )
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to clear customer addresses"
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await verifyAuthenticatedCustomer(request)
  if (!auth) {
    return NextResponse.json(
      { error: "Unauthorized: Valid customer session required." },
      { status: 401 }
    )
  }

  try {
    const identity = await resolveScopedIdentity(auth)
    const result = await deleteCustomerProfile(identity)
    if (!result.ok || !result.supabaseOk) {
      return NextResponse.json(
        {
          ok: false,
          error:
            result.supabaseError ||
            "Failed to delete account and saved addresses from database.",
        },
        { status: 500 }
      )
    }

    if (auth.source === "supabase") {
      await deleteSupabaseAuthUser(auth.uid).catch(() => {})
    }

    return NextResponse.json(
      { ok: true, deletedCount: result.deletedCount },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      }
    )
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete customer account"
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}
