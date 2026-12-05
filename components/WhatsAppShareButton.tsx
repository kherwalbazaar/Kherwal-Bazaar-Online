"use client"

import React from "react"
import WhatsAppIcon from "@/components/WhatsAppIcon"

interface WhatsAppShareButtonProps {
  title: string
  url?: string
  className?: string
}

export default function WhatsAppShareButton({
  title,
  url,
  className = "",
}: WhatsAppShareButtonProps) {
  const handleShare = () => {
    const shareUrl = url || (typeof window !== "undefined" ? window.location.href : "")
    const text = `${title}\n${shareUrl}`
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer")
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-label="Share on WhatsApp"
      className={`inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1ebe5d] ${className}`}
    >
      <WhatsAppIcon className="h-4 w-4" />
      <span>Share</span>
    </button>
  )
}
