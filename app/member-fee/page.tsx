import { generateMetadata } from "@/lib/metadata"
import { members, type PaymentHistory, getTotalCollection } from "@/lib/memberData"
import { getTotalExpenditure } from "@/lib/expenditureData"
import MiniHeader from "@/components/MiniHeader"

export const metadata = generateMetadata("member-fee")

export default function MemberFeePage() {
  const memberFeeStructuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Member Fee Information - SMS and JDK",
    description: "Membership fee information for SMS and JDK community",
    url: "https://adimlahahmandwa.org/member-fee",
    mainEntity: {
      "@type": "MonetaryAmount",
      currency: "INR",
      value: "3000",
      description: "Community membership fee for cultural activities and Jatra opera productions",
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: "https://adimlahahmandwa.org",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Member Fee",
          item: "https://adimlahahmandwa.org/member-fee",
        },
      ],
    },
  }

  const allPayments = members.flatMap((m) =>
    (m.paymentHistory || []).map((p) => ({
      ...p,
      memberId: m.id,
      memberName: m.name,
    }))
  )

  const groupedByCategory = allPayments.reduce(
    (acc: Record<string, (PaymentHistory & { memberId: string; memberName: string })[]>, item) => {
      const key = item.description?.trim() || "Other"
      if (!acc[key]) acc[key] = []
      acc[key].push(item)
      return acc
    },
    {}
  )

  const categories = Object.keys(groupedByCategory).sort((a, b) => a.localeCompare(b))

  const totalCollection = getTotalCollection()
  const totalExpenditure = getTotalExpenditure()
  const finalBalance = (totalCollection ?? 0) - (totalExpenditure ?? 0)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(memberFeeStructuredData) }}
      />

      <div className="max-w-md mx-auto min-h-screen brand-header-bg shadow-xl flex flex-col">
        <MiniHeader
          title="Member Fee"
          subtitle="Community Collection & Balance"
          backHref="/bazaar"
        />

        {/* Frosted Balance Summary */}
        <div className="px-4 pb-4">
          <div className="rounded-2xl bg-white/15 border border-white/25 p-4 text-white text-center shadow-sm">
            <div className="text-xs font-medium text-white/85">
              Final Balance (Collection - Expenditure)
            </div>
            <div className="text-4xl font-extrabold mt-1">
              ₹{Number(finalBalance).toLocaleString()}
            </div>
          </div>
        </div>

        {/* White Rounded Sheet */}
        <div className="flex-1 bg-[#F3F6F9] rounded-t-[28px] px-4 pt-5 pb-24 shadow-[0_-4px_24px_rgba(23,59,101,0.08)] space-y-4">
          <h2 className="text-base font-bold text-[#252B35]">
            Transaction History (by Category)
          </h2>

          {categories.length === 0 && (
            <p className="text-xs text-[#6B7280]">No transactions recorded yet.</p>
          )}

          {categories.map((cat) => {
            const items = groupedByCategory[cat]
            const total = items.reduce((sum, i) => sum + i.amount, 0)
            return (
              <div
                key={cat}
                className="bg-white rounded-2xl border border-[#E5E7EB] shadow-xs p-4"
              >
                <div className="flex items-baseline justify-between mb-2">
                  <h3 className="text-sm font-bold text-[#173B65]">{cat}</h3>
                  <div className="text-right">
                    <p className="text-[11px] text-[#6B7280]">Entries: {items.length}</p>
                    <p className="text-xs font-bold text-[#087F5B]">
                      Total: ₹{total.toLocaleString()}
                    </p>
                  </div>
                </div>

                <ul className="divide-y divide-[#E5E7EB]">
                  {items
                    .slice()
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .map((item) => (
                      <li key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-[#252B35]">
                            ₹{item.amount.toLocaleString()}{" "}
                            <span className="font-normal text-[#6B7280]">— {item.memberName}</span>
                          </p>
                          <p className="text-[10px] text-[#6B7280] mt-0.5">
                            {new Date(item.date).toLocaleDateString()}
                          </p>
                        </div>
                        {item.description && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#EEF3F8] text-[#173B65] font-medium shrink-0">
                            {item.description}
                          </span>
                        )}
                      </li>
                    ))}
                </ul>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}
