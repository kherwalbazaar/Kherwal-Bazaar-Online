"use client"

export default function ScrollingText() {
  return (
    <div className="w-full bg-white/90 py-2 mb-4 rounded-xl shadow-md overflow-hidden">
      <div className="relative">
        <div className="animate-scroll whitespace-nowrap">
          <span className="text-[#087F5B] font-bold text-sm inline-block px-4">
            OFFER ଅଫର୍ OFFER ଦୀପାବଳୀ ଉପଲକ୍ଷେ 1000 ଟଙ୍କାର Shopping ଉପରେ ଆକର୍ଷଣୀୟ ଉପହାର ।🎉🎊
          </span>
        </div>
      </div>

      <style jsx>{`
        @keyframes scroll {
          0% {
            transform: translateX(100%);
          }
          100% {
            transform: translateX(-100%);
          }
        }
        
        .animate-scroll {
          animation: scroll 20s linear infinite;
        }
      `}</style>
    </div>
  )
}
