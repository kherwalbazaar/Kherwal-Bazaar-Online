"use client"

import { useMemo, useState, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { getProducts, type Product } from "@/lib/getProducts"
import { addProductToSheet, updateProductInSheet, deleteProductFromSheet } from "@/lib/googleSheetActions"
import { DEFAULT_CATEGORIES } from "@/lib/constants"

export default function AdminProductsListPage() {
  const [q, setQ] = useState("")
  const [items, setItems] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ productName: "", slug: "", price: "", sellingPrice: "", category: "", image: "", quantity: "" })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Edit state
  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState<{ productName: string; slug: string; price: string; sellingPrice: string; category: string; image: string; quantity: string }>({ productName: "", slug: "", price: "", sellingPrice: "", category: "", image: "", quantity: "" })
  const [editSaving, setEditSaving] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)

  const categoryOptions = DEFAULT_CATEGORIES.map(c => c.name)

  // Fetch products on mount
  useEffect(() => {
    loadProducts()
  }, [])

  async function loadProducts() {
    setLoading(true)
    const products = await getProducts()
    setItems(products && Array.isArray(products) ? products : [])
    setLoading(false)
  }

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return items
    return items.filter((p) =>
      [p.name, p.category, p.slug].some((v) => (v || "").toLowerCase().includes(s))
    )
  }, [q, items])

  const makeSlug = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!form.productName || !form.slug || !form.price) {
      setError("Name, slug and price are required.")
      return
    }

    setSaving(true)
    try {
      const response = await addProductToSheet({
        ...form,
        name: form.productName, // Map productName to name for sheet
        sellingPrice: form.sellingPrice || form.price,
        categorySlug: form.category // Map category input to categorySlug
      })

      if (response.status === "error") {
        throw new Error(response.message || "Failed to add product")
      }

      // Optimistic update
      setItems(prev => [...prev, {
        name: form.productName,
        slug: form.slug,
        price: Number(form.price),
        category: form.category,
        image: form.image,
        quantity: Number(form.quantity) || 0,
        sellingPrice: Number(form.sellingPrice || form.price)
      }])

      setOpen(false)
      setForm({ productName: "", slug: "", price: "", sellingPrice: "", category: "", image: "", quantity: "" })
      alert("Product added! It may take a moment to appear in the live sheet.")
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setEditError(null)

    setEditSaving(true)
    try {
      const response = await updateProductInSheet({
        ...editForm,
        name: editForm.productName,
        sellingPrice: editForm.sellingPrice,
        categorySlug: editForm.category
      })

      if (response.status === "error") {
        throw new Error(response.message || "Failed to update product")
      }

      setItems(prev => prev.map(p => p.slug === editForm.slug ? {
        ...p,
        name: editForm.productName,
        price: Number(editForm.price),
        category: editForm.category,
        image: editForm.image,
        quantity: Number(editForm.quantity) || 0,
        sellingPrice: Number(editForm.sellingPrice)
      } : p))

      setEditOpen(false)
      alert("Product updated!")
    } catch (err: any) {
      setEditError(err.message)
    } finally {
      setEditSaving(false)
    }
  }

  const handleDelete = async (slug: string) => {
    if (!confirm("Are you sure you want to delete this product?")) return;

    try {
      const response = await deleteProductFromSheet(slug)
      if (response.status === "error") throw new Error(response.message)

      setItems(prev => prev.filter(p => p.slug !== slug))
    } catch (err: any) {
      alert("Failed to delete: " + err.message)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Products</h1>
        <div className="flex items-center gap-3">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search (name, category, slug)" className="w-64" />
          <Button onClick={loadProducts} variant="outline" size="icon" title="Refresh">
            ↻
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>Add Product</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Add New Product</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAdd} className="space-y-3">
                {error && <div className="text-sm text-red-600">{error}</div>}
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="text-sm text-gray-600 font-medium">Product Name</label>
                    <Input
                      placeholder="e.g. Men Shirt"
                      value={form.productName}
                      onChange={(e) => {
                        const v = e.target.value
                        setForm((prev) => ({
                          ...prev,
                          productName: v,
                          slug: prev.category ? makeSlug(v) : prev.slug,
                        }))
                      }}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600 font-medium">Slug</label>
                    <Input value={form.slug} readOnly className="bg-gray-50" required />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600 font-medium">Category</label>
                    <select
                      className="w-full border rounded-md px-3 py-2 bg-white"
                      value={form.category}
                      onChange={(e) => {
                        const v = e.target.value
                        setForm((prev) => ({
                          ...prev,
                          category: v,
                          slug: prev.productName ? makeSlug(prev.productName) : prev.slug,
                        }))
                      }}
                    >
                      <option value="">Select category</option>
                      {categoryOptions.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm text-gray-600 font-medium">Price (MRP)</label>
                    <Input type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-[#087F5B]">Selling Price</label>
                    <Input type="number" step="0.01" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} required />
                  </div>
                  <div className="col-span-2">
                    <label className="text-sm text-gray-600 font-medium">Image URL</label>
                    <Input value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="https://..." />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="secondary" type="button" onClick={() => setOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save to Google Sheet"}</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {loading && (
        <div className="p-4 text-sm text-gray-600">Loading products from Google Sheet...</div>
      )}

      <div className="overflow-auto rounded-lg border bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-100 text-gray-700 font-semibold border-b">
            <tr>
              <th className="p-3 text-left w-14">#</th>
              <th className="p-3 text-left w-20">Image</th>
              <th className="p-3 text-left">Name / Slug</th>
              <th className="p-3 text-left">Category</th>
              <th className="p-3 text-right">MRP</th>
              <th className="p-3 text-right text-[#087F5B]">Selling Price</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p, i) => (
              <tr key={`${p.slug}-${i}`} className="border-b hover:bg-gray-50 transition-colors">
                <td className="p-3 text-gray-500">{i + 1}</td>
                <td className="p-3">
                  <div className="h-12 w-12 rounded bg-gray-100 overflow-hidden border border-gray-200">
                    <img src={p.image} alt={p.name} className="h-full w-full object-cover" />
                  </div>
                </td>
                <td className="p-3">
                  <div className="font-medium text-gray-900">{p.name}</div>
                  <div className="text-xs text-gray-500">{p.slug}</div>
                </td>
                <td className="p-3">
                  <span className="px-2 py-1 rounded-full text-xs font-medium bg-[#EEF3F8] text-[#173B65] capitalize">
                    {p.category}
                  </span>
                </td>
                <td className="p-3 text-right text-[#6B7280] line-through">₹{p.price}</td>
                <td className="p-3 text-right font-bold text-[#087F5B]">₹{p.sellingPrice || p.price}</td>
                <td className="p-3 text-right space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8"
                    onClick={() => {
                      setEditError(null)
                      // @ts-ignore
                      setEditForm({
                        productName: p.name,
                        slug: p.slug,
                        price: String(p.price),
                        sellingPrice: String(p.sellingPrice || p.price),
                        category: p.category || "",
                        image: p.image || ""
                      })
                      setEditOpen(true)
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    className="h-8"
                    onClick={() => handleDelete(p.slug)}
                  >
                    Delete
                  </Button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && !loading && (
              <tr>
                <td colSpan={7} className="p-10 text-center text-gray-500">
                  No products found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Product: {editForm.slug}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-3">
            {editError && <div className="text-sm text-red-600">{editError}</div>}
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-sm text-gray-600 font-medium">Product Name</label>
                <Input value={editForm.productName} onChange={(e) => setEditForm({ ...editForm, productName: e.target.value })} required />
              </div>
              <div>
                <label className="text-sm text-gray-600 font-medium">Slug</label>
                <Input value={editForm.slug} disabled className="bg-gray-50" />
              </div>
              <div>
                <label className="text-sm text-gray-600 font-medium">Category</label>
                <select
                  className="w-full border rounded-md px-3 py-2 bg-white"
                  value={editForm.category}
                  onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                >
                  <option value="">Select category</option>
                  {categoryOptions.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm text-gray-600 font-medium">Price (MRP)</label>
                <Input type="number" step="0.01" value={editForm.price} onChange={(e) => setEditForm({ ...editForm, price: e.target.value })} required />
              </div>
              <div>
                <label className="text-sm text-gray-600 font-medium text-green-700">Selling Price</label>
                <Input type="number" step="0.01" value={editForm.sellingPrice} onChange={(e) => setEditForm({ ...editForm, sellingPrice: e.target.value })} required />
              </div>
              <div className="col-span-2">
                <label className="text-sm text-gray-600 font-medium">Image URL</label>
                <Input value={editForm.image} onChange={(e) => setEditForm({ ...editForm, image: e.target.value })} />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setEditOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={editSaving}>{editSaving ? "Saving…" : "Update Google Sheet"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
