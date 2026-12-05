"use client"

import React, { useRef } from "react"
import { Button } from "@/components/ui/button"

interface HorizontalScrollerProps {
  children: React.ReactNode
  className?: string
  itemWidth?: number // pixels to scroll per click, default 180
}

export default function HorizontalScroller({ children, className = "", itemWidth = 180 }: HorizontalScrollerProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  const scrollByAmount = (dir: "prev" | "next") => {
    const node = containerRef.current
    if (!node) return
    const amount = dir === "next" ? itemWidth : -itemWidth
    node.scrollBy({ left: amount, behavior: "smooth" })
  }

  return (
    <div className={`relative ${className}`}>
      {/* Scroll container */}
      <div ref={containerRef} className="overflow-x-auto no-scrollbar">
        <div className="flex gap-2 pr-10 snap-x snap-mandatory">
          {children}
        </div>
      </div>

      {/* Prev/Next controls */}
      <div className="pointer-events-none absolute inset-y-0 left-0 right-0 flex items-center justify-between">
        <div className="pl-1">
          <Button
            type="button"
            size="icon"
            variant="secondary"
            className="pointer-events-auto h-8 w-8 rounded-full shadow bg-white/90 hover:bg-white"
            onClick={() => scrollByAmount("prev")}
            aria-label="Scroll previous"
            title="Previous"
          >
            ‹
          </Button>
        </div>
        <div className="pr-1">
          <Button
            type="button"
            size="icon"
            variant="secondary"
            className="pointer-events-auto h-8 w-8 rounded-full shadow bg-white/90 hover:bg-white"
            onClick={() => scrollByAmount("next")}
            aria-label="Scroll next"
            title="Next"
          >
            ›
          </Button>
        </div>
      </div>
    </div>
  )
}
