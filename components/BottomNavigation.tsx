"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, Heart, ShoppingBag, ShoppingCart, User } from "lucide-react"
import { useApp } from "./AppProvider"
import ProfileAvatar from "./ProfileAvatar"

export default function BottomNavigation() {
  const pathname = usePathname()
  const { cartCount, wishlist, profile, authSession, isAuthenticated } = useApp()
  const profilePhotoUrl = profile.photoUrl || authSession?.photoUrl
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    const TOP_THRESHOLD = 60

    const syncVisibility = () => {
      setIsVisible(window.scrollY <= TOP_THRESHOLD)
    }

    syncVisibility()
    window.addEventListener("scroll", syncVisibility, { passive: true })
    window.addEventListener("popstate", syncVisibility)
    return () => {
      window.removeEventListener("scroll", syncVisibility)
      window.removeEventListener("popstate", syncVisibility)
    }
  }, [])

  // Hide on admin routes
  if (pathname?.startsWith("/admin") || pathname?.startsWith("/bare-admin")) {
    return null
  }

  const navItems = [
    {
      href: "/",
      label: "Home",
      icon: Home,
      isActive: pathname === "/",
      badge: 0,
    },
    {
      href: "/wishlist",
      label: "Wishlist",
      icon: Heart,
      isActive: pathname === "/wishlist",
      badge: isAuthenticated ? wishlist.length : 0,
    },
    {
      href: "/bazaar",
      label: "Shop",
      icon: ShoppingBag,
      isActive:
        pathname === "/bazaar" ||
        pathname === "/category" ||
        pathname?.startsWith("/category/") ||
        pathname === "/new-arrivals",
      badge: 0,
    },
    {
      href: "/cart",
      label: "Cart",
      icon: ShoppingCart,
      isActive: pathname === "/cart",
      badge: isAuthenticated ? cartCount : 0,
    },
    {
      href: "/profile",
      label: "Profile",
      icon: User,
      isActive: pathname === "/profile" || pathname === "/orders",
      badge: 0,
    },
  ]

  const foundIndex = navItems.findIndex((item) => item.isActive)
  const activeIndex = foundIndex >= 0 ? foundIndex : 0

  return (
    <nav
      aria-label="Bottom Navigation"
      aria-hidden={!isVisible}
      inert={!isVisible}
      className={`fixed bottom-0 left-0 right-0 z-50 pointer-events-none transition-[transform,opacity] duration-700 ease-in-out ${
        isVisible ? "translate-y-0 opacity-100" : "translate-y-[120%] opacity-0"
      }`}
    >
      <div className="max-w-md mx-auto px-3 pb-2.5 pt-6 pointer-events-none">
        <div className="relative h-16 pointer-events-auto drop-shadow-[0_6px_22px_rgba(23,59,101,0.16)]">
          {/* Sculpted 3-part header-colored background bar with sliding curved notch */}
          <div className="absolute inset-0 flex items-stretch overflow-hidden rounded-[22px] border border-white/25">
            <div
              className="bg-[#173B65] transition-[width] duration-300 ease-out shrink-0"
              style={{
                width: `max(0px, calc(${activeIndex * 20 + 10}% - 38px))`,
              }}
            />
            <svg
              width="76"
              height="64"
              viewBox="0 0 76 64"
              fill="none"
              className="shrink-0 block"
              aria-hidden="true"
            >
              <path
                d="M 0 0 C 10 0 11 32 38 32 C 65 32 66 0 76 0 L 76 64 L 0 64 Z"
                fill="#173B65"
              />
            </svg>
            <div className="bg-[#173B65] flex-1 min-w-0" />
          </div>

          {/* Floating elevated circle for the active tab */}
          <div
            className="absolute -top-6 w-12 h-12 rounded-full bg-white shadow-[0_6px_16px_rgba(23,59,101,0.28)] border-2 border-[#173B65] flex items-center justify-center transition-[left] duration-300 ease-out -translate-x-1/2 motion-safe:animate-pulse pointer-events-none"
            style={{
              left: `${activeIndex * 20 + 10}%`,
            }}
          >
            {(() => {
              const activeItem = navItems[activeIndex]
              const ActiveIcon = activeItem.icon
              return (
                <>
                  {activeItem.href === "/profile" ? (
                    <ProfileAvatar
                      photoUrl={profilePhotoUrl}
                      name={profile.name}
                      isAuthenticated={isAuthenticated}
                      className="w-9 h-9"
                      iconClassName="w-5 h-5 text-[#173B65] stroke-[2.2]"
                    />
                  ) : (
                    <ActiveIcon className="w-5 h-5 text-[#173B65] stroke-[2.2]" />
                  )}
                  {activeItem.badge > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#087F5B] text-white text-[10px] font-bold flex items-center justify-center shadow ring-2 ring-[#173B65]">
                      {activeItem.badge > 99 ? "99+" : activeItem.badge}
                    </span>
                  )}
                </>
              )
            })()}
          </div>

          {/* 5 clickable navigation items */}
          <div className="relative z-10 grid grid-cols-5 h-full items-center">
            {navItems.map((item, idx) => {
              const Icon = item.icon
              const isCurrent = idx === activeIndex
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-label={`Go to ${item.label}`}
                  className="h-full flex flex-col items-center justify-end pb-2.5 select-none"
                >
                  <div
                    className={`relative transition-all duration-200 mb-1 ${
                      isCurrent ? "opacity-0 scale-75 h-5" : "opacity-100 h-5 flex items-center"
                    }`}
                  >
                    {item.href === "/profile" ? (
                      <ProfileAvatar
                        photoUrl={profilePhotoUrl}
                        name={profile.name}
                        isAuthenticated={isAuthenticated}
                        className="w-5 h-5 ring-1 ring-white/80"
                        iconClassName="w-[19px] h-[19px] text-white/80 stroke-[1.8]"
                      />
                    ) : (
                      <Icon className="w-[19px] h-[19px] text-white/80 stroke-[1.8]" />
                    )}
                    {!isCurrent && item.badge > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#087F5B] text-white text-[9px] font-bold flex items-center justify-center">
                        {item.badge > 99 ? "99+" : item.badge}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[10px] leading-none transition-colors ${
                      isCurrent
                        ? "font-bold text-white"
                        : "font-medium text-white/75"
                    }`}
                  >
                    {item.label}
                  </span>
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </nav>
  )
}
