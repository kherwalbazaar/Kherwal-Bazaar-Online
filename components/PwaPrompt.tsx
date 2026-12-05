"use client"

import { useEffect, useState } from "react"

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

export default function PwaPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const hasShown = sessionStorage.getItem("pwaPromptShown") === "1"
    function handleBeforeInstallPrompt(e: Event) {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      if (!hasShown) {
        setVisible(true)
        sessionStorage.setItem("pwaPromptShown", "1")
      }
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt as EventListener)
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt as EventListener)
  }, [])

  const onInstall = async () => {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    const choice = await deferredPrompt.userChoice
    if (choice.outcome === "accepted") {
      setVisible(false)
      setDeferredPrompt(null)
    }
  }

  if (!visible) return null

  return (
    <div className="fixed inset-x-0 bottom-16 z-[60] flex justify-center px-4">
      <div className="max-w-md w-full rounded-2xl bg-white text-[#252B35] shadow-xl border border-[#E5E7EB] p-4 flex items-center gap-3">
        <img
          src="/placeholder-logo.png"
          alt="KHERWAL BAZAAR"
          className="w-10 h-10 rounded-lg"
        />
        <div className="flex-1">
          <div className="font-bold">Install KHERWAL BAZAAR?</div>
          <div className="text-xs text-[#6B7280]">Add to your device for faster access.</div>
        </div>
        <button
          onClick={onInstall}
          className="bg-[#173B65] hover:bg-[#122E50] text-white text-sm font-medium px-3 py-2 rounded-lg transition"
        >
          Install
        </button>
        <button
          onClick={() => setVisible(false)}
          className="text-[#6B7280] hover:text-[#252B35] text-sm px-2 py-2"
          aria-label="Dismiss"
        >
          Not now
        </button>
      </div>
    </div>
  )
}


