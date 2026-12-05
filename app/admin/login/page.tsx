"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

export default function AdminLoginPage() {
  const router = useRouter()
  const DEMO_EMAIL = "balakramtudu1993@gmail.com"
  const DEMO_PASSWORD = "admin@kherwalbazaar.in"
  const [email, setEmail] = useState(DEMO_EMAIL)
  const [password, setPassword] = useState(DEMO_PASSWORD)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        const fromSearch = sessionStorage.getItem("adminEntry") === "1"
        if (!fromSearch) {
          router.replace("/search?q=admin@kherwalbazaar.in")
        }
      }
    } catch {
      router.replace("/search?q=admin@kherwalbazaar.in")
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const em = email.trim()
      const pw = password
      if (!em || !pw) {
        throw new Error("Email and password are required")
      }
      if (em !== DEMO_EMAIL || pw !== DEMO_PASSWORD) {
        throw new Error("Invalid email or password")
      }
      if (typeof window !== "undefined") {
        localStorage.setItem("adminAuthed", "true")
        localStorage.setItem("adminEmail", em)
        try { sessionStorage.removeItem("adminEntry") } catch {}
      }
      router.replace("/admin/dashboard")
    } catch (err: any) {
      setError(err?.message || "Login failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F3F6F9] p-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm bg-white border border-[#E5E7EB] rounded-2xl shadow-sm p-6 space-y-4">
        <h1 className="text-lg font-bold text-[#173B65]">Admin Login</h1>
        {error && <div className="text-sm text-red-600">{error}</div>}
        <div>
          <label className="block text-sm text-gray-600 mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full border rounded-md px-3 py-2"
            placeholder={DEMO_EMAIL}
          />
        </div>
        <div>
          <label className="block text-sm text-gray-600 mb-1">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full border rounded-md px-3 py-2"
            placeholder={DEMO_PASSWORD}
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#173B65] hover:bg-[#122E50] text-white font-semibold rounded-xl py-2.5 transition"
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </div>
  )
}

