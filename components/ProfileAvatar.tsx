"use client"

import { useEffect, useState } from "react"
import { User } from "lucide-react"
import { cn } from "@/lib/utils"

interface ProfileAvatarProps {
  photoUrl?: string
  name?: string
  isAuthenticated?: boolean
  className?: string
  iconClassName?: string
}

/**
 * Renders the user's Gmail/Google profile photo when authenticated and available,
 * falling back to the standard User icon on error or guest state.
 */
export default function ProfileAvatar({
  photoUrl,
  name,
  isAuthenticated = false,
  className,
  iconClassName,
}: ProfileAvatarProps) {
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    setHasError(false)
  }, [photoUrl])

  if (isAuthenticated && photoUrl && !hasError) {
    return (
      <img
        src={photoUrl}
        alt={name || "Profile"}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={cn("rounded-full object-cover", className)}
      />
    )
  }

  return <User className={iconClassName} />
}
