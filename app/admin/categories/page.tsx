"use client"

import { useMemo, useState } from "react"
import { categories as categoriesMap, categoryIcons } from "@/lib/products"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

export default function AdminCategoriesPage() {
  type CategoryItem = { id: string; title: string; productSlugs: string[]; icon?: string }

  const [items, setItems] = useState<CategoryItem[]>(() =>
    Object.entries(categoriesMap).map(([id, c]) => ({ id, title: c.title, productSlugs: c.productSlugs.slice(), icon: categoryIcons[id] }))
  )
  const [q, setQ] = useState("")

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return items
    return items.filter((c) => c.title.toLowerCase().includes(s) || c.id.toLowerCase().includes(s))
  }, [q, items])

  // Add dialog state
  const [addOpen, setAddOpen] = useState(false)
  const [addForm, setAddForm] = useState<{ title: string; id: string; icon: string }>({ title: "", id: "", icon: "" })
  const [addError, setAddError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Edit dialog state
  const [editOpen, setEditOpen] = useState(false)
  const [editForm, setEditForm] = useState<{ title: string; id: string; originalId: string; icon: string }>({ title: "", id: "", originalId: "", icon: "" })
  const [editError, setEditError] = useState<string | null>(null)
  const [editSaving, setEditSaving] = useState(false)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Categories</h1>
        <div className="flex items-center gap-3">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search categories" className="w-64" />
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button>Add Category</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Add Category</DialogTitle>
              </DialogHeader>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  setAddError(null)
                  const title = addForm.title.trim()
                  const id = addForm.id.trim().toLowerCase().replace(/\s+/g, "-")
                  const icon = addForm.icon.trim()
                  if (!title || !id) {
                    setAddError("Title and ID (slug) are required.")
                    return
                  }
                  if (items.some((c) => c.id === id)) {
                    setAddError("A category with this ID already exists.")
                    return
                  }
                  setSaving(true)
                  try {
                    setItems((prev) => [...prev, { id, title, productSlugs: [], icon }])
                    setAddOpen(false)
                    setAddForm({ title: "", id: "", icon: "" })
                  } finally {
                    setSaving(false)
                  }
                }}
                className="space-y-3"
              >
                {addError && <div className="text-sm text-red-600">{addError}</div>}
                <div>
                  <label className="text-sm text-gray-600">Title</label>
                  <Input value={addForm.title} onChange={(e) => setAddForm({ ...addForm, title: e.target.value })} required />
                </div>
                <div>
                  <label className="text-sm text-gray-600">ID (slug)</label>
                  <Input value={addForm.id} onChange={(e) => setAddForm({ ...addForm, id: e.target.value })} required />
                </div>
                <div>
                  <label className="text-sm text-gray-600">Icon URL</label>
                  <Input value={addForm.icon} onChange={(e) => setAddForm({ ...addForm, icon: e.target.value })} placeholder="https://..." />
                </div>
                {(addForm.icon.trim()) && (
                  <div>
                    <div className="text-xs text-gray-600 mb-1">Icon Preview</div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={addForm.icon.trim()} alt="Icon Preview" className="h-16 w-16 object-cover rounded border" />
                  </div>
                )}
                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="overflow-auto rounded-lg border bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="p-3 text-left">Icon</th>
              <th className="p-3 text-left">Title</th>
              <th className="p-3 text-left">ID</th>
              <th className="p-3 text-right">Products</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id} className="border-t">
                <td className="p-3">
                  <div className="h-10 w-10 rounded bg-gray-100 overflow-hidden flex items-center justify-center">
                    {c.icon || categoryIcons[c.id] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={(c.icon || categoryIcons[c.id])!} alt={c.title} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-xs text-gray-600">{c.title.charAt(0)}</span>
                    )}
                  </div>
                </td>
                <td className="p-3">{c.title}</td>
                <td className="p-3">{c.id}</td>
                <td className="p-3 text-right">{c.productSlugs.length}</td>
                <td className="p-3 text-right space-x-2">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setEditError(null)
                      setEditForm({ title: c.title, id: c.id, originalId: c.id, icon: c.icon || categoryIcons[c.id] || "" })
                      setEditOpen(true)
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => {
                      setItems((prev) => prev.filter((x) => x.id !== c.id))
                    }}
                  >
                    Delete
                  </Button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="p-10">
                  <div className="text-center text-gray-600 text-sm">No categories found</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Category</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setEditError(null)
              const title = editForm.title.trim()
              const id = editForm.id.trim().toLowerCase().replace(/\s+/g, "-")
              const icon = editForm.icon.trim()
              if (!title || !id) {
                setEditError("Title and ID (slug) are required.")
                return
              }
              if (id !== editForm.originalId && items.some((c) => c.id === id)) {
                setEditError("A category with this ID already exists.")
                return
              }
              setEditSaving(true)
              try {
                setItems((prev) => prev.map((c) => (c.id === editForm.originalId ? { ...c, id, title, icon } : c)))
                setEditOpen(false)
              } finally {
                setEditSaving(false)
              }
            }}
            className="space-y-3"
          >
            {editError && <div className="text-sm text-red-600">{editError}</div>}
            <div>
              <label className="text-sm text-gray-600">Title</label>
              <Input value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} required />
            </div>
            <div>
              <label className="text-sm text-gray-600">ID (slug)</label>
              <Input value={editForm.id} onChange={(e) => setEditForm({ ...editForm, id: e.target.value })} required />
            </div>
            <div>
              <label className="text-sm text-gray-600">Icon URL</label>
              <Input value={editForm.icon} onChange={(e) => setEditForm({ ...editForm, icon: e.target.value })} placeholder="https://..." />
            </div>
            {(editForm.icon.trim()) && (
              <div>
                <div className="text-xs text-gray-600 mb-1">Icon Preview</div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={editForm.icon.trim()} alt="Icon Preview" className="h-16 w-16 object-cover rounded border" />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" type="button" onClick={() => setEditOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={editSaving}>{editSaving ? "Saving…" : "Save"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
