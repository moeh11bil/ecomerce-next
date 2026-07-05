"use client"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/Button"
import { Search, Trash2 } from "lucide-react"
import { api } from "@/lib/api"
import { User } from "@/lib/types"
import { getSession } from "@/actions/session"
import ConfirmModal from "@/components/admin/ConfirmModal"
import toast from "react-hot-toast"

export default function AdminCustomers() {
  const [token, setToken] = useState<string | null>(null)
  const [customers, setCustomers] = useState<(User & { totalOrders: number })[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [limit, setLimit] = useState(5)
  const [showConfirm, setShowConfirm] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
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
        const data = await api.customers.list(page, limit, searchTerm, token)
        if (!cancelled) {
          setCustomers(data.users)
          setTotalPages(Math.ceil(data.total / data.limit))
        }
      } catch {
        if (!cancelled) toast.error("Gagal memuat pelanggan")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [token, page, limit, searchTerm, refreshKey])

  const handleDelete = async () => {
    if (!deletingId || !token) return
    try {
      await api.customers.delete(deletingId, token)
      toast.success("Pelanggan berhasil dihapus")
      setRefreshKey(k => k + 1)
    } catch {
      toast.error("Gagal menghapus pelanggan")
    }
  }

  if (loading) return <div className="p-6">Loading...</div>

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
        <h1 className="text-2xl font-bold text-gray-800">Manajemen Pelanggan</h1>
        <p className="text-gray-500 mt-1">Daftar pelanggan terdaftar.</p>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-200">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Cari pelanggan..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Nama</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Email</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Total Pesanan</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {customers.map((c) => (
              <tr key={c.id} className="hover:bg-gray-50 transition">
                <td className="px-6 py-4 text-sm font-medium text-gray-900">{c.name}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{c.email}</td>
                <td className="px-6 py-4 text-sm text-gray-900">{c.totalOrders}</td>
                <td className="px-6 py-4">
                  <button
                    onClick={() => { setDeletingId(c.id); setShowConfirm(true) }}
                    className="p-1.5 rounded-lg hover:bg-red-50"
                  >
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
        </select>
        <Button disabled={page === 1} onClick={() => setPage(page - 1)} variant="secondary">Previous</Button>
        <span className="text-sm">Page {page} of {totalPages || 1}</span>
        <Button disabled={page >= totalPages} onClick={() => setPage(page + 1)} variant="secondary">Next</Button>
      </div>

      <ConfirmModal
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleDelete}
        title="Hapus Pelanggan"
        message="Apakah Anda yakin ingin menghapus pelanggan ini? Semua data terkait (pesanan, alamat, dll) akan ikut terhapus."
        confirmLabel="Hapus"
      />
    </div>
  )
}
