"use client"

import React, { useState } from "react"
import Link from "next/link"
import { Palette, ChevronRight } from "lucide-react"
import WhatsAppIcon from "@/components/WhatsAppIcon"

const services = [
  {
    key: "bill-book",
    title: "Bill Book Printing",
    desc: "Custom sizes, numbering, perforation.",
    icon: "https://ik.imagekit.io/kherwalbazaar/Printing%20Logo.png?updatedAt=1759997722545",
  },
  {
    key: "money-receipt",
    title: "Money Receipt Printing",
    desc: "Duplicate/triplicate, serial, logo.",
    icon: "https://ik.imagekit.io/kherwalbazaar/Printing%20Logo.png?updatedAt=1759997722545",
  },
  {
    key: "jatra-ticket",
    title: "Jatra Ticket Printing",
    desc: "Tear-off, numbered, anti-copy.",
    icon: "https://ik.imagekit.io/kherwalbazaar/Printing%20Logo.png?updatedAt=1759997722545",
  },
  {
    key: "tshirt-print",
    title: "T-Shirt Printing",
    desc: "DTF, vinyl, screen; all sizes.",
    icon: "https://ik.imagekit.io/kherwalbazaar/T-Shirt.png?updatedAt=1760068030543",
  },
  {
    key: "banner-flex",
    title: "Banner & Flex Printing",
    desc: "Indoor/outdoor, eyelets, lamination.",
    icon: "https://ik.imagekit.io/kherwalbazaar/Printing%20Logo2.png?updatedAt=1759997716774",
  },
] as const

export default function PrintingPage() {
  const [active, setActive] = useState<string | null>(null)

  return (
    <div className="max-w-md mx-auto min-h-screen brand-header-bg shadow-xl flex flex-col">
      {/* Top Brand Header */}
      <div className="px-4 pt-4 pb-3 flex items-center text-white">
        <div>
          <h1 className="text-lg font-bold leading-tight">
            Kherwal Printing Press
          </h1>
          <p className="text-xs text-white/80">Bahanada, Khunta, Mayurbhanj</p>
        </div>
      </div>

      {/* My Design Banner inside Header */}
      <div className="px-4 pb-4">
        <Link
          href="/printing/my-design"
          className="bg-white rounded-2xl px-4 py-3 flex items-center justify-between shadow-sm hover:shadow transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EEF3F8] text-[#173B65] flex items-center justify-center">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#252B35]">My Design Gallery</div>
              <div className="text-[11px] text-[#6B7280]">
                View sample posters, cards & banners
              </div>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#173B65] flex items-center gap-0.5">
            View All
            <ChevronRight className="w-4 h-4" />
          </span>
        </Link>
      </div>

      {/* White Rounded Sheet */}
      <div className="flex-1 bg-[#F3F6F9] rounded-t-[28px] px-4 pt-5 pb-24 shadow-[0_-4px_24px_rgba(23,59,101,0.08)] space-y-3">
        <h2 className="text-base font-bold text-[#252B35] mb-1">
          Printing Services
        </h2>

        {services.map((s) => {
          const isActive = active === s.key
          const waLink = `https://wa.me/919583252256?text=${encodeURIComponent(
            `Hii *KHERWAL BAZAAR*\nI want to Print *${s.title}* for my Programs`
          )}`

          return (
            <div
              key={s.key}
              role="button"
              tabIndex={0}
              onClick={() => setActive((prev) => (prev === s.key ? null : s.key))}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  setActive((prev) => (prev === s.key ? null : s.key))
                }
              }}
              className={`rounded-2xl border p-3.5 transition-all cursor-pointer select-none ${
                isActive
                  ? "border-[#173B65] bg-[#F3F6F9] shadow-md"
                  : "border-[#E5E7EB] bg-white shadow-xs hover:shadow-md"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-[#252B35] text-sm">{s.title}</h3>
                  <p className="text-xs text-[#6B7280] mt-0.5">{s.desc}</p>

                  <div className="mt-3">
                    <a
                      href={waLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1.5 bg-[#087F5B] hover:bg-[#066749] text-white text-xs font-semibold px-3.5 py-2 rounded-xl shadow-sm transition"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5" />
                      Order on WhatsApp
                    </a>
                  </div>
                </div>

                {s.icon && (
                  <div className="w-14 h-14 rounded-2xl bg-[#F3F6F9] border border-[#E5E7EB] flex items-center justify-center shrink-0 p-1.5">
                    <img
                      src={s.icon}
                      alt={s.title}
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
