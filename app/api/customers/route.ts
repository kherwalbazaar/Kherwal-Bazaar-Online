import { NextRequest, NextResponse } from "next/server"
import {
  listCustomerProfiles,
  upsertCustomerProfileWithStatus,
} from "@/lib/server/commerceStore"
import type { SavedAddress, StructuredAddress } from "@/lib/address"
import type { AppLanguage } from "@/lib/profileTranslations"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const customers = await listCustomerProfiles()
    return NextResponse.json(
      { customers },
      { status: 200, headers: { "Cache-Control": "no-store" } }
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
        (body?.name?.trim() && body.name.trim() !== "Kherwal Guest")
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
