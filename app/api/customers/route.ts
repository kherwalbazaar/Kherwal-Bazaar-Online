import { NextRequest, NextResponse } from "next/server"
import {
  deleteCustomerProfile,
  listCustomerProfilesWithMeta,
  setCustomerBlockedStatus,
  upsertCustomerProfileWithStatus,
} from "@/lib/server/commerceStore"
import { requireAdminRequest } from "@/lib/server/adminGuard"
import type { SavedAddress, StructuredAddress } from "@/lib/address"
import type { AppLanguage } from "@/lib/profileTranslations"

export const dynamic = "force-dynamic"
export const revalidate = 0
export const fetchCache = "force-no-store"

export async function GET() {
  try {
    const result = await listCustomerProfilesWithMeta()
    return NextResponse.json(
      {
        customers: result.customers,
        supabaseOk: result.supabaseOk,
        supabaseError: result.supabaseError,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      }
    )
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load customer profiles"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      uid?: string
      name?: string
      phone?: string
      email?: string
      photoUrl?: string
      authProvider?: "phone" | "google"
      address?: string
      structuredAddress?: StructuredAddress | null
      savedAddresses?: SavedAddress[]
      clearAddresses?: boolean
      garmentSizes?: {
        topShirt: string
        bottomTrouser: string
        footwear: string
        notes: string
      }
      refundPreference?: {
        method: "UPI" | "BANK"
        upiId: string
        accountHolder: string
        accountNumber: string
        ifsc: string
      }
      appLanguage?: AppLanguage
      notificationPrefs?: {
        orderUpdates: boolean
        offersAndPromos: boolean
      }
    }

    const hasIdentity = Boolean(
      body?.uid?.trim() ||
        body?.phone?.trim() ||
        body?.email?.trim() ||
        (body?.name?.trim() && body.name.trim() !== "Guest User")
    )

    if (!hasIdentity) {
      return NextResponse.json(
        { error: "Customer identity (name, phone, email, or uid) is required." },
        { status: 400 }
      )
    }

    const { customer, supabaseOk, supabaseError } =
      await upsertCustomerProfileWithStatus({
        uid: body.uid,
        name: body.name || "Kherwal Member",
        phone: body.phone,
        email: body.email,
        photoUrl: body.photoUrl,
        authProvider: body.authProvider,
        address: body.address,
        structuredAddress: body.structuredAddress,
        savedAddresses: body.savedAddresses,
        clearAddresses: body.clearAddresses,
        garmentSizes: body.garmentSizes,
        refundPreference: body.refundPreference,
        appLanguage: body.appLanguage,
        notificationPrefs: body.notificationPrefs,
      })

    return NextResponse.json(
      { ok: true, customer, supabaseOk, supabaseError },
      { status: 200 }
    )
  } catch (err) {
    console.error("POST /api/customers failed:", err)
    const message =
      err instanceof Error ? err.message : "Failed to save customer profile"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const denied = requireAdminRequest(request)
  if (denied) return denied

  try {
    const body = (await request.json()) as {
      key?: string
      blocked?: boolean
    }
    const key = String(body?.key || "").trim()
    if (!key) {
      return NextResponse.json(
        { error: "Customer key is required." },
        { status: 400 }
      )
    }

    const result = await setCustomerBlockedStatus(key, Boolean(body.blocked))
    if (!result.ok) {
      return NextResponse.json(
        { error: result.supabaseError || "Customer not found." },
        { status: 404 }
      )
    }
    return NextResponse.json(result, { status: 200 })
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update customer status"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const denied = requireAdminRequest(request)
  if (denied) return denied

  try {
    const body = (await request.json().catch(() => ({}))) as {
      key?: string
      phone?: string
      email?: string
      uid?: string
    }
    const keyParam = request.nextUrl.searchParams.get("key") || ""
    const key = String(body?.key || keyParam || "").trim()
    const phone = body?.phone ? String(body.phone).trim() : undefined
    const email = body?.email ? String(body.email).trim() : undefined
    const uid = body?.uid ? String(body.uid).trim() : undefined

    if (!key && !phone && !email && !uid) {
      return NextResponse.json(
        { error: "Customer key or phone is required." },
        { status: 400 }
      )
    }

    const result = await deleteCustomerProfile({ key, phone, email, uid })
    if (!result.ok || !result.supabaseOk) {
      return NextResponse.json(
        {
          error:
            result.supabaseError ||
            "Failed to delete customer from Supabase online_customers.",
        },
        { status: 500 }
      )
    }

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      },
    })
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete customer profile"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
