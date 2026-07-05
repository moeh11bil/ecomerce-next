"use client"
import { useState, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { 
  ShoppingBag, 
  Users, 
  DollarSign, 
  Package,
  TrendingUp,
  AlertTriangle,
  Star,
  Wallet,
  Truck,
  Eye,
  Clock,
} from "lucide-react"
import { Button } from "@/components/ui/Button"
import { api } from "@/lib/api"
import { getSession } from "@/actions/session"
import { formatCurrency } from "@/lib/utils"
import { DashboardData } from "@/lib/types"

const BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace("/api", "") || "http://localhost:4000"

const statusLabels: Record<string, string> = {
  pending: "Menunggu Pembayaran",
  menunggu_konfirmasi: "Menunggu Konfirmasi",
  diproses: "Diproses",
  dikirim: "Dikirim",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
}

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  menunggu_konfirmasi: "bg-orange-100 text-orange-700",
  diproses: "bg-blue-100 text-blue-700",
  dikirim: "bg-indigo-100 text-indigo-700",
  selesai: "bg-green-100 text-green-700",
  dibatalkan: "bg-red-100 text-red-700",
}

export default function AdminDashboard() {
  const [token, setToken] = useState("")
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getSession().then(session => {
      if (session?.token) setToken(session.token)
    })
  }, [])

  useEffect(() => {
    if (!token) return
    api.admin.dashboard(token).then(d => {
      setData(d)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [token])

  if (loading) return <div className="p-6 text-gray-500">Memuat dashboard...</div>
  if (!data) return <div className="p-6 text-red-500">Gagal memuat data</div>

  const statsCards = [
    {
      title: "Total Pendapatan",
      value: `Rp ${(data.totalRevenue || 0).toLocaleString()}`,
      icon: DollarSign,
      bgGradient: "from-green-500 to-emerald-600",
      description: "Dari semua pesanan (tidak termasuk dibatalkan)",
    },
    {
      title: "Total Pesanan",
      value: data.totalOrders.toLocaleString(),
      icon: ShoppingBag,
      bgGradient: "from-blue-500 to-indigo-600",
      description: `${data.ordersByStatus?.pending || 0} menunggu pembayaran`,
    },
    {
      title: "Total Pelanggan",
      value: data.totalCustomers.toLocaleString(),
      icon: Users,
      bgGradient: "from-purple-500 to-pink-600",
      description: "Akun terdaftar",
    },
    {
      title: "Total Produk",
      value: data.totalProducts.toLocaleString(),
      icon: Package,
      bgGradient: "from-orange-500 to-red-600",
      description: `${data.lowStockProducts?.length || 0} produk stok menipis`,
    },
  ]

  const formatDate = (iso: string) => {
    const d = new Date(iso)
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
  }

  const paymentMethodBreakdown = () => {
    const methods: Record<string, number> = {}
    if (data.recentOrders) {
      for (const o of data.recentOrders) {
        const m = o.paymentMethod || "bank_transfer"
        methods[m] = (methods[m] || 0) + 1
      }
    }
    const total = Object.values(methods).reduce((a, b) => a + b, 0) || 1
    const labels: Record<string, string> = { bank_transfer: "Transfer", qris: "QRIS", cod: "COD" }
    const colors: Record<string, string> = { bank_transfer: "bg-purple-500", qris: "bg-blue-500", cod: "bg-green-500" }
    return Object.entries(methods).map(([k, v]) => ({
      label: labels[k] || k,
      pct: Math.round((v / total) * 100),
      color: colors[k] || "bg-gray-500",
    }))
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800">Dashboard Admin</h1>
          <p className="text-gray-500 mt-1">Selamat datang kembali! Berikut ringkasan toko Anda.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {statsCards.map((stat, idx) => (
          <div key={idx} className="bg-white rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-200 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <div className={`w-12 h-12 bg-gradient-to-br ${stat.bgGradient} rounded-xl flex items-center justify-center shadow-lg`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
            </div>
            <h3 className="text-2xl font-bold text-gray-800">{stat.value}</h3>
            <p className="text-sm text-gray-500 mt-1">{stat.title}</p>
            <p className="text-xs text-gray-400 mt-2">{stat.description}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-red-100 rounded-xl flex items-center justify-center">
                <AlertTriangle className="w-4 h-4 text-red-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-800">Stok Menipis</h3>
                <p className="text-xs text-gray-500">Produk dengan stok &le; 5</p>
              </div>
            </div>
            <Link href="/admin/products" className="text-xs text-blue-600 hover:underline">Lihat Semua →</Link>
          </div>
          <div className="p-5 space-y-3">
            {data.lowStockProducts?.length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">Tidak ada produk dengan stok menipis</p>
            ) : (
              data.lowStockProducts.map((p) => (
                <div key={p.id} className="flex items-center justify-between p-3 bg-red-50/30 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center overflow-hidden shadow-sm">
                      {p.image ? <Image src={p.image.startsWith("http") ? p.image : `${BASE_URL}${p.image}`} alt={p.name} width={40} height={40} unoptimized className="w-full h-full object-cover" /> : <Package className="w-5 h-5 text-gray-400" />}
                    </div>
                    <div>
                      <p className="font-medium text-gray-800 text-sm">{p.name}</p>
                      <p className="text-xs text-gray-500">{formatCurrency(p.price)}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500">Stok</p>
                    <p className="font-bold text-red-600 text-lg">{p.stock}</p>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="px-5 py-3 bg-gray-50 border-t border-gray-200">
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {data.lowStockProducts?.length || 0} produk perlu restock segera
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-green-100 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-800">Produk Terlaris</h3>
                <p className="text-xs text-gray-500">Berdasarkan jumlah terjual</p>
              </div>
            </div>
            <Link href="/admin/products" className="text-xs text-blue-600 hover:underline">Lihat Semua →</Link>
          </div>
          <div className="p-5 space-y-4">
            {data.topProducts?.length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">Belum ada produk terjual</p>
            ) : (
              data.topProducts.map((p, idx) => (
                <div key={p.productId} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center font-bold text-gray-600">#{idx + 1}</div>
                    <div>
                      <p className="font-medium text-gray-800 text-sm">{p.name}</p>
                      <p className="text-xs text-gray-500">{p.totalSold} terjual</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 flex flex-wrap justify-between items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-100 rounded-xl flex items-center justify-center">
              <ShoppingBag className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-800">Pesanan Terbaru</h3>
              <p className="text-xs text-gray-500">5 pesanan terakhir</p>
            </div>
          </div>
          <Link href="/admin/orders">
            <Button variant="outline" size="sm"><Eye className="w-4 h-4 mr-2" /> Kelola Pesanan</Button>
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID Pesanan</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Pelanggan</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tanggal</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.recentOrders?.map((o) => (
                <tr key={o.id} className="hover:bg-gray-50 transition">
                  <td className="px-5 py-3 text-sm font-medium text-gray-800">#{o.id.slice(0, 8)}</td>
                  <td className="px-5 py-3 text-sm text-gray-600">{o.user?.name || "Unknown"}</td>
                  <td className="px-5 py-3 text-sm text-gray-500">{formatDate(o.createdAt)}</td>
                  <td className="px-5 py-3 text-sm font-semibold text-gray-800">{formatCurrency(o.total)}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusColors[o.status] || "bg-gray-100 text-gray-700"}`}>
                      {statusLabels[o.status] || o.status}
                    </span>
                  </td>
                </tr>
              ))}
              {(!data.recentOrders || data.recentOrders.length === 0) && (
                <tr><td colSpan={5} className="px-5 py-8 text-center text-gray-400">Belum ada pesanan</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-purple-100 rounded-xl flex items-center justify-center">
              <Wallet className="w-4 h-4 text-purple-600" />
            </div>
            <h3 className="font-semibold text-gray-800">Metode Pembayaran</h3>
          </div>
          <div className="space-y-3">
            {paymentMethodBreakdown().length === 0 ? (
              <p className="text-sm text-gray-400">Belum ada data</p>
            ) : (
              paymentMethodBreakdown().map((m) => (
                <div key={m.label} className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">{m.label}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                      <div className={`h-full ${m.color} rounded-full`} style={{ width: `${m.pct}%` }}></div>
                    </div>
                    <span className="text-sm font-semibold">{m.pct}%</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-yellow-100 rounded-xl flex items-center justify-center">
              <Star className="w-4 h-4 text-yellow-600" />
            </div>
            <h3 className="font-semibold text-gray-800">Rating & Ulasan</h3>
          </div>
          <div className="text-center">
            <p className="text-4xl font-bold text-gray-800">{data.avgRating ? data.avgRating.toFixed(1) : "0"}</p>
            <div className="flex justify-center gap-1 my-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star key={star} className={`w-4 h-4 ${star <= Math.round(data.avgRating || 0) ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`} />
              ))}
            </div>
            <p className="text-sm text-gray-500">Berdasarkan {data.totalReviews} ulasan</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-200">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-green-100 rounded-xl flex items-center justify-center">
              <Truck className="w-4 h-4 text-green-600" />
            </div>
            <h3 className="font-semibold text-gray-800">Status Pesanan</h3>
          </div>
          <div className="space-y-3">
            {["pending", "menunggu_konfirmasi", "diproses", "dikirim", "selesai", "dibatalkan"].map(s => (
              <div key={s} className="flex justify-between items-center">
                <span className="text-sm text-gray-600">{statusLabels[s]}</span>
                <span className="font-semibold">{data.ordersByStatus?.[s] || 0}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
