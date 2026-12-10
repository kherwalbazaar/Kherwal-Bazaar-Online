export default function Loading() {
  return (
    <div className="max-w-md mx-auto min-h-screen brand-header-bg shadow-xl flex flex-col">
      <div className="px-4 pt-4 pb-4 flex items-center gap-3">
        <div className="flex-1 h-10 rounded-full bg-white/25 animate-pulse" />
        <div className="w-8 h-8 rounded-full bg-white/20 animate-pulse" />
        <div className="w-8 h-8 rounded-full bg-white/20 animate-pulse" />
        <div className="w-8 h-8 rounded-full bg-white/20 animate-pulse" />
      </div>

      <div className="flex-1 bg-[#F3F6F9] rounded-t-[28px] px-4 pt-5 pb-28 space-y-5">
        <div className="grid grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <div className="w-14 h-14 rounded-2xl bg-[#F3F6F9] animate-pulse" />
              <div className="w-10 h-2.5 rounded bg-[#E5E7EB] animate-pulse" />
            </div>
          ))}
        </div>

        <div className="h-28 rounded-2xl bg-[#F3F6F9] animate-pulse" />

        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-52 rounded-2xl bg-[#F3F6F9] border border-[#E5E7EB] animate-pulse"
            />
          ))}
        </div>
      </div>
    </div>
  )
}
