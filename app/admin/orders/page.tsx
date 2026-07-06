"use client"
import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/Button"
import { Search, Package, X, Upload } from "lucide-react"
import { api } from "@/lib/api"
import { Order } from "@/lib/types"
import { getSession } from "@/actions/session"
import { onWsEvent } from "@/lib/websocket"
import toast from "react-hot-toast"

const BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:4000"

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [limit, setLimit] = useState(10)
  const [token, setToken] = useState("")
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [deliveryModal, setDeliveryModal] = useState<{ orderId: string } | null>(null)
  const [deliveryFile, setDeliveryFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [viewPhoto, setViewPhoto] = useState<string | null>(null)
  const [rejectingId, setRejectingId] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const fetchOrdersRef = useRef<() => Promise<void>>(async () => {})
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    getSession().then(session => {
      if (session?.token) setToken(session.token)
    })
  }, [])

  useEffect(() => {
    const unsub1 = onWsEvent("order_status", () => {
      setRefreshKey(k => k + 1)
    })
    const unsub2 = onWsEvent("notification", () => {
      setRefreshKey(k => k + 1)
    })
    return () => { unsub1(); unsub2() }
  }, [token])

  useEffect(() => {
    if (!token) return
    let cancelled = false
    const load = async () => {
      setLoading(true)
      try {
        const data = await api.admin.orders.list(page, limit, searchTerm, statusFilter, token)
        if (!cancelled) {
          setOrders(data.orders)
          setTotalPages(Math.ceil(data.total / data.limit))
        }
      } catch {
        if (!cancelled) toast.error("Gagal memuat pesanan")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchOrdersRef.current = load
    load()
    return () => { cancelled = true }
  }, [page, limit, searchTerm, statusFilter, token, refreshKey])

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    if (newStatus === "selesai") {
      setDeliveryModal({ orderId })
      setDeliveryFile(null)
      return
    }
    setUpdatingId(orderId)
    try {
      await api.admin.orders.updateStatus(orderId, newStatus, token)
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o))
      toast.success("Status berhasil diperbarui")
    } catch {
      toast.error("Gagal memperbarui status")
    } finally {
      setUpdatingId(null)
    }
  }

  const handleConfirmDelivery = async () => {
    if (!deliveryModal || !deliveryFile) return
    setUploading(true)
    try {
      const url = await api.upload(deliveryFile, token)
      await api.admin.orders.updateStatus(deliveryModal.orderId, "selesai", token, url)
      setOrders(prev => prev.map(o => o.id === deliveryModal.orderId ? { ...o, status: "selesai", deliveryPhoto: url } : o))
      toast.success("Status berhasil diperbarui")
      setDeliveryModal(null)
      setDeliveryFile(null)
    } catch {
      toast.error("Gagal memperbarui status")
    } finally {
      setUploading(false)
    }
  }

  const handleRejectPayment = async (orderId: string) => {
    if (!confirm("Tolak bukti bayar ini? Pesanan akan dikembalikan ke status Menunggu Pembayaran.")) return
    setRejectingId(orderId)
    try {
      await api.admin.orders.rejectPayment(orderId, token)
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: "pending", paymentProof: null } : o))
      toast.success("Bukti bayar ditolak")
    } catch {
      toast.error("Gagal menolak bukti bayar")
    } finally {
      setRejectingId(null)
    }
  }

  const allStatusOptions = [
    { value: "pending", label: "Menunggu Pembayaran" },
    { value: "menunggu_konfirmasi", label: "Menunggu Konfirmasi" },
    { value: "diproses", label: "Diproses" },
    { value: "dikirim", label: "Dikirim" },
    { value: "selesai", label: "Selesai" },
    { value: "dibatalkan", label: "Dibatalkan" },
  ]

  const allowedTransitions: Record<string, string[]> = {
    pending: ["menunggu_konfirmasi", "dibatalkan"],
    menunggu_konfirmasi: ["diproses", "pending", "dibatalkan"],
    diproses: ["dikirim", "dibatalkan"],
    dikirim: ["selesai", "dibatalkan"],
    selesai: [],
    dibatalkan: [],
  }

  const getStatusOptions = (currentStatus: string) => allStatusOptions.filter(o => allowedTransitions[currentStatus]?.includes(o.value))

  const statusStyles: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-700 border-yellow-200",
    menunggu_konfirmasi: "bg-orange-100 text-orange-700 border-orange-200",
    diproses: "bg-blue-100 text-blue-700 border-blue-200",
    dikirim: "bg-indigo-100 text-indigo-700 border-indigo-200",
    selesai: "bg-green-100 text-green-700 border-green-200",
    dibatalkan: "bg-red-100 text-red-700 border-red-200",
  }

  if (!token) return <div className="p-6">Memuat sesi...</div>

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
        <h1 className="text-2xl font-bold text-gray-800">Manajemen Pesanan</h1>
        <p className="text-gray-500 mt-1">Lihat dan kelola pesanan pelanggan.</p>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-200 flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Cari pesanan atau pelanggan..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="p-2 border border-gray-200 rounded-xl text-sm"
        >
          <option value="">Semua Status</option>
          {allStatusOptions.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">ID Pesanan</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Pelanggan</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Kirim Ke</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Item</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Total</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Bayar</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Status</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Tanggal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">Memuat...</td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    <Package className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                    Belum ada pesanan
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">#{o.id.slice(0, 8)}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{o.user?.name}</td>
                    <td className="px-6 py-4 text-xs text-gray-500 max-w-[140px]">
                      {o.addressName && (
                        <div>
                          <p className="font-medium text-gray-700">{o.addressName}</p>
                          <p>{o.addressStreet}</p>
                          <p>{o.addressCity}</p>
                        </div>
                      )}
                      {!o.addressName && <span className="text-gray-400">-</span>}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{o.items.length} item</td>
                    <td className="px-6 py-4 text-sm font-semibold text-gray-900">Rp {o.total.toLocaleString()}</td>
                    <td className="px-6 py-4">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        o.paymentMethod === "cod" ? "bg-gray-100 text-gray-600" :
                        o.paymentMethod === "qris" ? "bg-purple-100 text-purple-700" :
                        "bg-blue-100 text-blue-700"
                      }`}>
                        {o.paymentMethod === "bank_transfer" ? "Transfer" :
                         o.paymentMethod === "qris" ? "QRIS" : "COD"}
                      </span>
                      {o.paymentProof && (
                        <>
                          <button onClick={() => setViewPhoto(`${BASE_URL}${o.paymentProof}`)} className="block mt-1 text-[10px] text-blue-600 hover:text-blue-700 font-medium">
                            Lihat Bukti Bayar
                          </button>
                          {o.status === "menunggu_konfirmasi" && (
                            <button
                              onClick={() => handleRejectPayment(o.id)}
                              disabled={rejectingId === o.id}
                              className="block mt-1 text-[10px] text-red-600 hover:text-red-700 font-medium"
                            >
                              {rejectingId === o.id ? "Menolak..." : "Tolak"}
                            </button>
                          )}
                        </>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <select
                        value={o.status}
                        onChange={(e) => handleStatusChange(o.id, e.target.value)}
                        disabled={updatingId === o.id || getStatusOptions(o.status).length === 0}
                        className={`text-xs font-medium rounded-full px-2 py-1 border outline-none cursor-pointer ${
                          statusStyles[o.status] || "bg-gray-100 text-gray-700 border-gray-200"
                        }`}
                      >
                        <option value={o.status}>{allStatusOptions.find(s => s.value === o.status)?.label || o.status}</option>
                        {getStatusOptions(o.status).map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                      {o.deliveryPhoto && o.status === "selesai" && (
                        <button onClick={() => setViewPhoto(`${BASE_URL}${o.deliveryPhoto}`)} className="mt-2 px-2 text-xs text-blue-600 hover:text-blue-700 font-medium">
                          Lihat Bukti
                        </button>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">{new Date(o.createdAt).toLocaleDateString("id-ID")}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-center items-center gap-4 mt-4 pb-4">
        <select value={limit} onChange={(e) => { setLimit(parseInt(e.target.value)); setPage(1); }} className="p-2 border rounded-xl text-sm">
          <option value={5}>5 per page</option>
          <option value={10}>10 per page</option>
          <option value={20}>20 per page</option>
          <option value={50}>50 per page</option>
        </select>
        <Button disabled={page === 1} onClick={() => setPage(page - 1)} variant="secondary">Previous</Button>
        <span className="text-sm">Page {page} of {totalPages || 1}</span>
        <Button disabled={page >= totalPages} onClick={() => setPage(page + 1)} variant="secondary">Next</Button>
      </div>

      {/* Delivery Photo Modal */}
      {deliveryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md mx-4 p-6 relative animate-fade-in-up">
            <button onClick={() => { setDeliveryModal(null); setDeliveryFile(null) }} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold mb-2">Upload Bukti Penerimaan</h3>
            <p className="text-sm text-gray-500 mb-6">Upload foto sebagai bukti bahwa pesanan telah diterima oleh pembeli.</p>
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-blue-400 transition" onClick={() => fileRef.current?.click()}>
              {deliveryFile ? (
                <div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={URL.createObjectURL(deliveryFile)} alt="Preview" className="w-32 h-32 object-cover mx-auto rounded-lg mb-2" />
                  <p className="text-sm text-gray-600">{deliveryFile.name}</p>
                </div>
              ) : (
                <div>
                  <Upload className="w-10 h-10 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">Klik untuk pilih foto</p>
                </div>
              )}
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => setDeliveryFile(e.target.files?.[0] || null)} />
            </div>
            <div className="flex gap-3 mt-6">
              <Button variant="outline" className="flex-1" onClick={() => { setDeliveryModal(null); setDeliveryFile(null) }}>Batal</Button>
              <Button className="flex-1" onClick={handleConfirmDelivery} disabled={!deliveryFile} isLoading={uploading}>Konfirmasi Selesai</Button>
            </div>
          </div>
        </div>
      )}

      {/* View Photo Modal */}
      {viewPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setViewPhoto(null)}>
          <div className="max-w-2xl mx-4 max-h-[90vh]" onClick={e => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={viewPhoto} alt="Bukti penerimaan" className="w-full h-auto max-h-[85vh] object-contain rounded-xl shadow-2xl" />
          </div>
        </div>
      )}
    </div>
  )
}
