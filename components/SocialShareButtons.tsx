"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { generateSocialSharingUrls } from "@/lib/metadata"
import { Share2, Facebook, Send, Linkedin, Mail } from "lucide-react"
import WhatsAppIcon from "./WhatsAppIcon"

interface SocialShareButtonsProps {
  pageKey: string
  customTitle?: string
  customDescription?: string
}

export default function SocialShareButtons({ pageKey, customTitle, customDescription }: SocialShareButtonsProps) {
  const [showShareModal, setShowShareModal] = useState(false)
  const [canNativeShare, setCanNativeShare] = useState(false)
  const sharingUrls = generateSocialSharingUrls(pageKey, customTitle, customDescription)

  useEffect(() => {
    setCanNativeShare(
      typeof navigator !== "undefined" && typeof navigator.share === "function"
    )
  }, [])

  const handleShare = (platform: string, url: string) => {
    window.open(url, "_blank", "width=600,height=400,scrollbars=yes,resizable=yes")
    setShowShareModal(false)
  }

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: customTitle || "SMS and JDK",
          text: customDescription || "Join our Santali community",
          url: window.location.href,
        })
        setShowShareModal(false)
      } catch (error) {
        console.log("Error sharing:", error)
      }
    }
  }

  return (
    <Dialog open={showShareModal} onOpenChange={setShowShareModal}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="bg-blue-500 hover:bg-blue-600 text-white border-blue-500"
          aria-label="Share this page on social media"
        >
          <Share2 className="w-4 h-4 mr-2" />
          Share
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm mx-auto">
        <DialogHeader>
          <DialogTitle className="text-center text-blue-600">Share with Community</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3 p-4">
          {/* Native Share (if supported) */}
          {canNativeShare && (
            <Button
              onClick={handleNativeShare}
              className="flex flex-col items-center p-4 bg-gray-100 hover:bg-gray-200 text-gray-800"
            >
              <Share2 className="w-6 h-6 mb-2" />
              <span className="text-xs">Share</span>
            </Button>
          )}

          {/* Facebook */}
          <Button
            onClick={() => handleShare("Facebook", sharingUrls.facebook)}
            className="flex flex-col items-center p-4 bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Facebook className="w-6 h-6 mb-2" />
            <span className="text-xs">Facebook</span>
          </Button>

          {/* WhatsApp */}
          <Button
            onClick={() => handleShare("WhatsApp", sharingUrls.whatsapp)}
            className="flex flex-col items-center p-4 bg-green-500 hover:bg-green-600 text-white"
          >
            <WhatsAppIcon className="w-6 h-6 mb-2" />
            <span className="text-xs">WhatsApp</span>
          </Button>

          {/* Telegram */}
          <Button
            onClick={() => handleShare("Telegram", sharingUrls.telegram)}
            className="flex flex-col items-center p-4 bg-blue-400 hover:bg-blue-500 text-white"
          >
            <Send className="w-6 h-6 mb-2" />
            <span className="text-xs">Telegram</span>
          </Button>

          {/* LinkedIn */}
          <Button
            onClick={() => handleShare("LinkedIn", sharingUrls.linkedin)}
            className="flex flex-col items-center p-4 bg-blue-700 hover:bg-blue-800 text-white"
          >
            <Linkedin className="w-6 h-6 mb-2" />
            <span className="text-xs">LinkedIn</span>
          </Button>

          {/* Email */}
          <Button
            onClick={() => handleShare("Email", sharingUrls.email)}
            className="flex flex-col items-center p-4 bg-gray-600 hover:bg-gray-700 text-white"
          >
            <Mail className="w-6 h-6 mb-2" />
            <span className="text-xs">Email</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
