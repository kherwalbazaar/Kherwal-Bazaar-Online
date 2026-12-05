"use client"

import { Home, Building2, Briefcase, MapPin } from "lucide-react"

export function getAddressLabelIcon(label: string) {
  const lower = label.toLowerCase()
  if (lower === "home") return Home
  if (lower === "office" || lower === "shop/office" || lower.includes("shop")) {
    return Building2
  }
  if (lower === "work") return Briefcase
  return MapPin
}

export default function AddressLabelBadge({ label }: { label: string }) {
  const Icon = getAddressLabelIcon(label)
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-[#EEF3F8] text-[#173B65] border border-[#173B65]/15">
      <Icon className="w-3 h-3" />
      {label}
    </span>
  )
}
