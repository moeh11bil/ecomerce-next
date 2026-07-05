"use client"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/Button"
import { Plus, Search, Edit, Trash2 } from "lucide-react"
import { api } from "@/lib/api"
import { Category } from "@/lib/types"
import { getSession } from "@/actions/session"
import toast from "react-hot-toast"
import ConfirmModal from "@/components/admin/ConfirmModal"
import CategoryModal from "@/components/admin/CategoryModal"

export default function AdminCategories() {
  const [token, setToken] = useState<string | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [limit, setLimit] = useState(5)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    getSession().then(s => { if (s) setToken(s.token) })
  }, [])

  useEffect(() => {
    if (!token) return
    let cancelled = false
    const load = async () => {
      setLoading(true)
      try {
        const data = await api.categories.list(page, limit, searchTerm)
        if (!cancelled) {
          setCategories(data.categories)
          setTotalPages(Math.ceil(data.total / data.limit))
        }
      } catch {
        if (!cancelled) toast.error("Gagal memuat kategori")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [token, page, limit, searchTerm, refreshKey])

  const handleSave = async (category: Category) => {
    if (!token) return
    try {
      if (category.id) {
        await api.categories.update(category.id, category.name, token)
        toast.success("Kategori diperbarui")
      } else {
        await api.categories.create(category.name, token)
        toast.success("Kategori ditambahkan")
      }
      setRefreshKey(k => k + 1)
    } catch {
      toast.error("Gagal menyimpan kategori")
    }
  }

  const handleDelete = async () => {
    if (deletingId && token) {
      try {
        await api.categories.delete(deletingId, token)
        toast.success("Kategori dihapus")
        setIsConfirmOpen(false)
        setRefreshKey(k => k + 1)
      } catch {
        toast.error("Gagal menghapus kategori")
      }
    }
  }

  if (loading) return <div className="p-6">Loading...</div>

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800">Manajemen Kategori</h1>
          <p className="text-gray-500 mt-1">Kelola kategori produk toko Anda</p>
        </div>
        <Button onClick={() => { setEditingCategory(null); setIsModalOpen(true); }} variant="primary">
          <Plus className="w-4 h-4 mr-2" /> Tambah Kategori
        </Button>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-200">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Cari kategori..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase">Nama Kategori</th>
              <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {categories.map(cat => (
              <tr key={cat.id} className="hover:bg-gray-50 transition">
                <td className="px-6 py-4 text-sm font-medium text-gray-800">{cat.name}</td>
                <td className="px-6 py-4 text-right flex gap-2 justify-end">
                  <button onClick={() => { setEditingCategory(cat); setIsModalOpen(true); }} className="p-1.5 rounded-lg hover:bg-gray-100">
                    <Edit className="w-4 h-4 text-blue-500" />
                  </button>
                  <button onClick={() => { setDeletingId(cat.id); setIsConfirmOpen(true); }} className="p-1.5 rounded-lg hover:bg-gray-100">
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-center items-center gap-4 mt-4 pb-4">
        <select value={limit} onChange={(e) => { setLimit(parseInt(e.target.value)); setPage(1); }} className="p-2 border rounded-xl text-sm">
          <option value={5}>5 per page</option>
          <option value={10}>10 per page</option>
          <option value={20}>20 per page</option>
        </select>
        <Button disabled={page === 1} onClick={() => setPage(page - 1)} variant="secondary">Previous</Button>
        <span className="text-sm">Page {page} of {totalPages}</span>
        <Button disabled={page === totalPages} onClick={() => setPage(page + 1)} variant="secondary">Next</Button>
      </div>

      <CategoryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        category={editingCategory}
      />
      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleDelete}
        title="Hapus Kategori"
        message="Apakah Anda yakin ingin menghapus kategori ini? Tindakan ini tidak dapat dibatalkan."
      />
    </div>
  )
}