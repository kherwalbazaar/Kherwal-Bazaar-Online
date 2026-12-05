"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { ChevronDown, Search, Loader2, Check, X } from "lucide-react"

export type SelectOption = {
  id: string
  name: string
  meta?: string | null
}

interface SearchableSelectProps {
  id?: string
  label: string
  required?: boolean
  placeholder: string
  searchPlaceholder?: string
  valueId: string
  valueLabel?: string
  options: SelectOption[]
  disabled?: boolean
  loading?: boolean
  error?: string | null
  emptyMessage?: string
  onSelect: (option: SelectOption) => void
  onRetry?: () => void
}

export default function SearchableSelect({
  id,
  label,
  required = false,
  placeholder,
  searchPlaceholder = "Type to search...",
  valueId,
  valueLabel,
  options,
  disabled = false,
  loading = false,
  error = null,
  emptyMessage = "No matching options found.",
  onSelect,
  onRetry,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const containerRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const selectedOption = useMemo(
    () => options.find((o) => o.id === valueId),
    [options, valueId]
  )
  const displayValue = selectedOption?.name || valueLabel || ""

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter(
      (o) =>
        o.name.toLowerCase().includes(q) ||
        (o.meta && o.meta.toLowerCase().includes(q))
    )
  }, [options, query])

  useEffect(() => {
    if (!open) return
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleOutside)
    return () => document.removeEventListener("mousedown", handleOutside)
  }, [open])

  useEffect(() => {
    if (open) {
      setQuery("")
      const t = setTimeout(() => inputRef.current?.focus(), 20)
      return () => clearTimeout(t)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={id}
        className="block text-[11px] font-semibold text-gray-700 mb-1"
      >
        {label}
        {required && <span className="text-rose-500 ml-0.5">*</span>}
      </label>

      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`w-full px-3 py-2.5 rounded-xl border text-left text-xs flex items-center justify-between gap-2 transition ${
          disabled
            ? "bg-[#F3F6F9] border-[#E5E7EB] text-[#6B7280] cursor-not-allowed"
            : open
            ? "bg-white border-[#173B65] ring-2 ring-[#173B65]/15 text-[#252B35]"
            : "bg-[#F3F6F9] border-[#E5E7EB] hover:border-[#173B65] text-[#252B35]"
        }`}
      >
        <span className={`truncate ${displayValue ? "font-medium text-[#252B35]" : "text-[#6B7280]"}`}>
          {loading ? "Loading..." : displayValue || placeholder}
        </span>

        <span className="flex items-center gap-1 shrink-0 text-[#6B7280]">
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#173B65]" />
          ) : (
            <ChevronDown
              className={`w-4 h-4 transition-transform ${open ? "rotate-180 text-[#173B65]" : ""}`}
            />
          )}
        </span>
      </button>

      {error && (
        <div className="mt-1 flex items-center justify-between text-[11px] text-red-600">
          <span>{error}</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="font-semibold text-[#173B65] underline ml-2"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {open && !disabled && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 bg-white rounded-2xl border border-[#E5E7EB] shadow-xl overflow-hidden">
          {/* Search input */}
          <div className="p-2 border-b border-[#E5E7EB] bg-[#F3F6F9]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-xs text-[#252B35] placeholder:text-[#6B7280] outline-none focus:border-[#173B65]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label="Clear search"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Options list */}
          <ul
            role="listbox"
            className="max-h-52 overflow-y-auto divide-y divide-gray-50"
          >
            {loading ? (
              <li className="px-3 py-4 text-center text-xs text-[#6B7280] flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#173B65]" />
                <span>Loading options...</span>
              </li>
            ) : filtered.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-[#6B7280]">
                {emptyMessage}
              </li>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.id === valueId
                return (
                  <li key={opt.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onSelect(opt)
                        setOpen(false)
                      }}
                      className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition ${
                        isSelected
                          ? "bg-[#EEF3F8] text-[#173B65] font-bold"
                          : "text-[#252B35] hover:bg-[#F3F6F9]"
                      }`}
                    >
                      <span className="truncate">{opt.name}</span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {opt.meta && (
                          <span className="text-[10px] text-[#6B7280]">
                            {opt.meta}
                          </span>
                        )}
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-[#173B65]" />
                        )}
                      </span>
                    </button>
                  </li>
                )
              })
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
