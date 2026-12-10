"use client"

import React, { useState } from "react"
import MiniHeader from "@/components/MiniHeader"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"

export default function MyDesignPage() {
  const [selected, setSelected] = useState<{
    src: string
    title: string
    desc: string
  } | null>(null)

  const images = [
    {
      src: "https://ik.imagekit.io/kherwalbazaar/Hotel%20Peladada.jpg?updatedAt=1761313187199",
      title: "Hotel Peladada",
      desc: "Promotional poster design for Hotel Peladada.",
    },
    {
      src: "https://ik.imagekit.io/kherwalbazaar/JARPA2.jpg?updatedAt=1757176904294",
      title: "Adim Owar Jarpa Opera",
      desc: "Large format banner design with bold typography and brand colors.",
    },
    {
      src: "https://ik.imagekit.io/kherwalbazaar/IMG-20250315-WA0001.jpg?updatedAt=1742021862796",
      title: "Ayo Anchar Opera",
      desc: "Triplicate receipt layout including serial and company logo.",
    },
    {
      src: "https://ik.imagekit.io/kherwalbazaar/MARRIAGE%20CARD.jpg?updatedAt=1761313601093",
      title: "Ticket Design",
      desc: "Numbered ticket with tear-off and anti-copy pattern.",
    },
    {
      src: "https://picsum.photos/id/1005/800/600",
      title: "T-Shirt Print",
      desc: "Vector artwork suitable for DTF and screen print.",
    },
    {
      src: "https://picsum.photos/id/1035/800/600",
      title: "Flex Poster",
      desc: "Outdoor flex poster with high-contrast imagery.",
    },
    {
      src: "https://picsum.photos/id/1041/800/600",
      title: "Bill Book",
      desc: "A5 bill book with perforation and numbering area.",
    },
  ]

  return (
    <div className="max-w-md mx-auto min-h-screen brand-header-bg shadow-xl flex flex-col">
      <MiniHeader title="My Design" subtitle="Sample Print Gallery" backHref="/printing" />

      <div className="flex-1 bg-[#F3F6F9] rounded-t-[28px] px-4 pt-5 pb-24 shadow-[0_-4px_24px_rgba(23,59,101,0.08)]">
        <div className="grid grid-cols-2 gap-3">
          {images.map((img) => (
            <button
              key={img.src}
              type="button"
              className="group overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xs hover:shadow-md transition text-left focus:outline-none focus:ring-2 focus:ring-[#173B65]"
              onClick={() => setSelected(img)}
            >
              <div className="aspect-square bg-[#F3F6F9] overflow-hidden">
                <img
                  src={img.src}
                  alt={img.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-2">
                <div className="text-xs font-bold text-[#252B35] line-clamp-1">
                  {img.title}
                </div>
                <div className="text-[10px] text-[#6B7280] line-clamp-1 mt-0.5">
                  Tap to preview
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-sm rounded-3xl">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="text-[#173B65]">{selected.title}</DialogTitle>
                <DialogDescription>Preview and details</DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <img
                  src={selected.src}
                  alt={selected.title}
                  className="w-full rounded-2xl object-cover"
                />
                <p className="text-xs text-gray-600">{selected.desc}</p>
                <div className="flex justify-end">
                  <Button
                    variant="secondary"
                    className="rounded-xl"
                    onClick={() => setSelected(null)}
                  >
                    Close
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
