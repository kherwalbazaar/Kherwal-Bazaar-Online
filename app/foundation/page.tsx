"use client"

import { useState } from "react"
import MiniHeader from "@/components/MiniHeader"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export default function FoundationPage() {
  const [selectedActivity, setSelectedActivity] = useState<any>(null)

  const activities = [
    {
      title: "Garment Distribution",
      date: "Jan 2025",
      image: "https://ik.imagekit.io/kherwalbazaar/KHERWAL%20BAZAAR/fdfd?updatedAt=1760444426039",
      description:
        "We distributed warm clothing and traditional garments to families in need during the winter season. This initiative helped over 50 families stay warm and comfortable, ensuring they have proper clothing for the cold months ahead.",
    },
    {
      title: "Food Distribution",
      date: "Nov 2024",
      image: "https://ik.imagekit.io/kherwalbazaar/KHERWAL%20BAZAAR/jkjk?updatedAt=1760444442989",
      description:
        "Our food distribution program provided essential groceries and meals to underprivileged families in our community. We distributed rice, lentils, vegetables, and other nutritious food items to ensure no family goes hungry during difficult times.",
    },
    {
      title: "Books for Students",
      date: "Aug 2024",
      image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTakVyvSWa99-XII-JhBPdA_tY6P8h2gURzDQ&s",
      description:
        "Educational support initiative where we provided textbooks, notebooks, and school supplies to students from economically disadvantaged backgrounds. This program helped 30+ students continue their education without financial barriers.",
    },
    {
      title: "Monetary Assistance",
      date: "May 2024",
      image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTakVyvSWa99-XII-JhBPdA_tY6P8h2gURzDQ&s",
      description:
        "Financial aid program providing direct monetary support to families facing medical emergencies, educational expenses, and other critical needs. We helped 25+ families with immediate financial assistance during their most challenging times.",
    },
  ]

  return (
    <div className="max-w-md mx-auto min-h-screen brand-header-bg shadow-xl flex flex-col">
      <MiniHeader
        title="Kherwal Foundation"
        subtitle="Community Care & Support"
        backHref="/profile"
      />

      <main className="flex-1 bg-[#F3F6F9] rounded-t-[28px] px-4 pt-5 pb-24 shadow-[0_-4px_24px_rgba(23,59,101,0.08)]">
        <div className="grid grid-cols-2 gap-3">
          {activities.map((a) => (
            <div
              key={a.title}
              className="rounded-2xl border border-[#E5E7EB] bg-white shadow-xs overflow-hidden transition-all hover:shadow-md hover:border-[#173B65]/30 cursor-pointer flex flex-col"
              role="button"
              tabIndex={0}
              onClick={() => setSelectedActivity(a)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault()
                  setSelectedActivity(a)
                }
              }}
            >
              <div className="w-full h-32 bg-[#F3F6F9]">
                <img
                  src={a.image}
                  alt={a.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-2.5 flex-1 flex flex-col justify-between">
                <div className="font-bold text-[#252B35] text-xs leading-snug">
                  {a.title}
                </div>
                <div className="mt-2 bg-[#173B65] text-white text-[10px] font-semibold px-2 py-1 rounded-lg text-center">
                  {a.date}
                </div>
              </div>
            </div>
          ))}
        </div>

        <Dialog
          open={!!selectedActivity}
          onOpenChange={(open) => {
            if (!open) setSelectedActivity(null)
          }}
        >
          <DialogContent className="max-w-sm rounded-3xl z-[60]">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold text-[#173B65]">
                {selectedActivity?.title}
              </DialogTitle>
              <DialogDescription className="text-xs text-[#087F5B] font-semibold">
                {selectedActivity?.date}
              </DialogDescription>
            </DialogHeader>

            {selectedActivity && (
              <div className="space-y-3">
                <div className="w-full h-48 rounded-2xl overflow-hidden bg-[#F3F6F9]">
                  <img
                    src={selectedActivity.image}
                    alt={selectedActivity.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  {selectedActivity.description}
                </p>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>
    </div>
  )
}
