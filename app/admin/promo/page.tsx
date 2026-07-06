"use client"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/Button"
import { Plus, Search, Edit, Trash2, Tag, Package } from "lucide-react"
import { api } from "@/lib/api"
import { Promo } from "@/lib/types"
import { getSession } from "@/actions/session"
import PromoModal from "@/components/admin/PromoModal"
import ConfirmModal from "@/components/admin/ConfirmModal"
import toast from "react-hot-toast"

export default function AdminPromo() {
  const [token, setToken] = useState<string | null>(null)
  const [promos, setPromos] = useState<Promo[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingPromo, setEditingPromo] = useState<Promo | null>(null)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    getSession().then(s => { if (s) setToken(s.token) })
  }, [])

  useEffect(() => {
    if (!token) return
    let cancelled = false
    const load = async () => {
      try {
        const data = await api.promos.list()
        if (!cancelled) setPromos(data.promos)
      } catch {
        if (!cancelled) toast.error("Gagal memuat promo")
      }
    }
    load()
    return () => { cancelled = true }
  }, [token, refreshKey])

  const handleSave = async (promo: Promo) => {
    if (!token) return
    try {
      if (promo.id) {
        await api.promos.update(promo.id, promo, token)
        toast.success("Promo berhasil diperbarui")
      } else {
        await api.promos.create(promo, token)
        toast.success("Promo berhasil ditambahkan")
      }
      setRefreshKey(k => k + 1)
    } catch {
      toast.error("Gagal menyimpan promo")
    }
  }

  const handleDelete = async () => {
    if (!token) return
    try {
      await api.promos.delete(deletingId!, token)
      toast.success("Promo berhasil dihapus")
      setRefreshKey(k => k + 1)
      setIsConfirmOpen(false)
    } catch {
      toast.error("Gagal menghapus promo")
    }
  }

  const filteredPromos = promos.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.code.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800">Manajemen Promo</h1>
          <p className="text-gray-500 mt-1">Kelola semua kode promo toko Anda</p>
        </div>
        <Button onClick={() => { setEditingPromo(null); setIsModalOpen(true); }} variant="primary">
          <Plus className="w-4 h-4 mr-2" /> Tambah Promo
        </Button>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-200">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Cari promo atau kode..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Promo</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipe</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Kode</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Diskon</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredPromos.map((promo) => (
                <tr key={promo.id} className="hover:bg-gray-50 transition">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                        <Tag className="w-5 h-5 text-blue-500" />
                      </div>
                      <span className="font-medium text-gray-800">{promo.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    {promo.products?.length ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full">
                        <Package className="w-3 h-3" /> Produk
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 bg-blue-50 px-2 py-1 rounded-full">
                        <Tag className="w-3 h-3" /> Umum
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    {promo.products?.length ? (
                      <span className="text-sm text-emerald-600 font-medium">{promo.products.length} produk</span>
                    ) : (
                      <span className="font-mono text-sm bg-gray-50 rounded px-2 py-1">{promo.code}</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-sm font-semibold text-green-600">{promo.discount}</td>
                  <td className="px-5 py-3 text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${promo.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                      {promo.isActive ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="px-5 py-3 flex gap-2">
                    <button onClick={() => { setEditingPromo(promo); setIsModalOpen(true); }} className="p-1.5 rounded-lg hover:bg-gray-100">
                      <Edit className="w-4 h-4 text-blue-500" />
                    </button>
                    <button onClick={() => { setDeletingId(promo.id); setIsConfirmOpen(true); }} className="p-1.5 rounded-lg hover:bg-gray-100">
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <PromoModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        promo={editingPromo}
      />
      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleDelete}
        title="Hapus Promo"
        message="Apakah Anda yakin ingin menghapus promo ini? Tindakan ini tidak dapat dibatalkan."
      />
    </div>
  )
}
