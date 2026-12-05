import Link from "next/link"

export default function BareAdminPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="text-center text-gray-700">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 200 120"
          className="mx-auto w-56 h-32 mb-5 opacity-80"
          aria-hidden="true"
        >
          <rect x="10" y="70" width="180" height="30" rx="8" fill="#f1f5f9" />
          <rect x="25" y="40" width="60" height="40" rx="6" fill="#e2e8f0" />
          <rect x="95" y="40" width="60" height="40" rx="6" fill="#e2e8f0" />
          <circle cx="55" cy="60" r="10" fill="#cbd5e1" />
          <circle cx="125" cy="60" r="10" fill="#cbd5e1" />
          <path d="M20 100 Q100 80 180 100" stroke="#e5e7eb" strokeWidth="3" fill="none" />
        </svg>
        <h1 className="text-lg font-semibold mb-1">No products available</h1>
        <p className="text-sm text-gray-500 mb-4">Add your first product to get started.</p>
        <Link
          href="/admin/products"
          className="inline-flex items-center px-4 py-2 rounded-md bg-blue-600 text-white text-sm hover:bg-blue-700"
        >
          Go to Products
        </Link>
      </div>
    </div>
  )
}
