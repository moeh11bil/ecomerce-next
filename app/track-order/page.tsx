"use client"
import { useState } from "react"
import { api } from "@/lib/api"
import { formatCurrency } from "@/lib/utils"
import { Search, Package, Camera, Clock, Settings, Truck, CheckCircle } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { Order } from "@/lib/types"

const statusSteps = [
  { key: "pending", label: "Menunggu", icon: Clock },
  { key: "menunggu_konfirmasi", label: "Konfirmasi", icon: Clock },
  { key: "diproses", label: "Diproses", icon: Settings },
  { key: "dikirim", label: "Dikirim", icon: Truck },
  { key: "selesai", label: "Selesai", icon: CheckCircle },
]

const statusStyle: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700 border-yellow-200",
  menunggu_konfirmasi: "bg-orange-100 text-orange-700 border-orange-200",
  diproses: "bg-blue-100 text-blue-700 border-blue-200",
  dikirim: "bg-indigo-100 text-indigo-700 border-indigo-200",
  selesai: "bg-green-100 text-green-700 border-green-200",
  dibatalkan: "bg-red-100 text-red-700 border-red-200",
}

const statusLabel: Record<string, string> = {
  pending: "Menunggu",
  menunggu_konfirmasi: "Menunggu Konfirmasi",
  diproses: "Diproses",
  dikirim: "Dikirim",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
}

export default function TrackOrderPage() {
  const [orderId, setOrderId] = useState("")
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleTrack = async () => {
    if (!orderId.trim()) return
    setLoading(true)
    setError("")
    setOrder(null)
    try {
      const cleanId = orderId.trim().replace(/^#/, "")
      const data = await api.orders.track(cleanId)
      setOrder(data)
    } catch {
      setError("Pesanan tidak ditemukan. Periksa kembali ID pesanan.")
    } finally {
      setLoading(false)
    }
  }

  const currentIdx = order ? statusSteps.findIndex(s => s.key === order.status) : -1

  return (
    <div className="max-w-2xl mx-auto py-10 px-4">
      <h1 className="text-2xl font-bold text-center mb-2">Lacak Pesanan</h1>
      <p className="text-sm text-gray-500 text-center mb-8">Masukkan ID pesanan untuk melacak status pengiriman</p>

      <div className="flex gap-2 mb-8">
        <input
          value={orderId}
          onChange={e => setOrderId(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleTrack()}
          placeholder="Masukkan ID pesanan (tanpa #)"
          className="flex-1 border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          onClick={handleTrack}
          suppressHydrationWarning
          disabled={loading || orderId.length === 0}
          className="bg-blue-600 text-white px-5 py-3 rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
        >
          <Search className="w-4 h-4" /> Lacak
        </button>
      </div>

      {loading && <p className="text-center text-sm text-gray-500">Mencari pesanan...</p>}

      {error && (
        <div className="text-center py-12">
          <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-sm text-gray-500">{error}</p>
        </div>
      )}

      {order && (
        <div className="space-y-6">
          <div className="border rounded-xl p-5">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-400">ID Pesanan</span>
              <span className={`text-xs font-medium border px-2 py-0.5 rounded-full ${statusStyle[order.status] || "bg-gray-100"}`}>
                {statusLabel[order.status] || order.status}
              </span>
            </div>
            <p className="text-sm font-mono text-gray-700">{order.id}</p>
          </div>

          {order.status === "dibatalkan" ? (
            <div className="border border-red-200 rounded-xl p-5 bg-red-50 text-center">
              <p className="text-sm text-red-600 font-medium">Pesanan ini telah dibatalkan</p>
            </div>
          ) : (
            <div className="border rounded-xl p-5">
              <div className="flex items-center">
                {statusSteps.map((step, i) => (
                  <div key={step.key} className="flex-1 flex flex-col items-center">
                    <div className="flex items-center w-full">
                      <div className={`h-0.5 flex-1 ${i > 0 ? (i <= currentIdx ? "bg-blue-600" : "bg-gray-200") : "invisible"}`} />
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mx-1 ${
                        i <= currentIdx ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-400"
                      }`}>
                        <step.icon className="w-4 h-4" />
                      </div>
                      <div className={`h-0.5 flex-1 ${i < statusSteps.length - 1 ? (i < currentIdx ? "bg-blue-600" : "bg-gray-200") : "invisible"}`} />
                    </div>
                    <span className={`text-[10px] mt-1 whitespace-nowrap ${i <= currentIdx ? "text-blue-600 font-medium" : "text-gray-400"}`}>
                      {step.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="border rounded-xl p-5">
            <h2 className="font-semibold text-sm mb-3">Detail Pesanan</h2>
            <div className="space-y-3">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg bg-gray-100 overflow-hidden relative flex-shrink-0">
                    <Image src={item.product.image} alt={item.product.name} fill className="object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Link href={`/products/${item.product.slug}`} className="text-sm font-medium text-gray-900 hover:text-blue-600 line-clamp-1">
                      {item.product.name}
                    </Link>
                    <p className="text-xs text-gray-500">{item.quantity} x {formatCurrency(item.price)}</p>
                  </div>
                  <p className="text-sm font-semibold">{formatCurrency(item.price * item.quantity)}</p>
                </div>
              ))}
            </div>

            <hr className="my-3" />

            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>Subtotal</span>
                <span>{formatCurrency(order.items.reduce((s, i) => s + i.price * i.quantity, 0))}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Diskon</span>
                  <span>-{formatCurrency(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between font-semibold text-base pt-1 border-t mt-1">
                <span>Total</span>
                <span>{formatCurrency(order.total)}</span>
              </div>
            </div>

            <div className="mt-3 text-xs text-gray-400 flex items-center gap-1">
              <span>Pembayaran:</span>
              <span className="font-medium text-gray-600">
                {order.paymentMethod === "bank_transfer" ? "Transfer Bank" :
                 order.paymentMethod === "qris" ? "QRIS" :
                 order.paymentMethod === "cod" ? "COD" : order.paymentMethod}
              </span>
            </div>

            {order.paymentProof && (
              <div className="mt-3 text-xs text-gray-400 flex items-center gap-1">
                <Camera className="w-3 h-3" />
                <span>Bukti Bayar:</span>
                <a href={order.paymentProof} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-700 font-medium">
                  Lihat
                </a>
              </div>
            )}
          </div>

          {order.deliveryPhoto && (
            <div className="border rounded-xl p-5">
              <h2 className="font-semibold text-sm mb-3 flex items-center gap-2">
                <Camera className="w-4 h-4" /> Bukti Pengiriman
              </h2>
              <div className="relative aspect-video rounded-lg overflow-hidden bg-gray-100">
                <Image src={order.deliveryPhoto} alt="Bukti pengiriman" fill className="object-cover" />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
