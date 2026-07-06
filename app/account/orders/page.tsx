"use client"
import { useState, useEffect } from "react"
import Image from "next/image"
import { Package, ChevronRight, Shield, Star, ShoppingBag, X, Upload, Download } from "lucide-react"
import { Button } from "@/components/ui/Button"
import { api } from "@/lib/api"
import { getSession } from "@/actions/session"
import { formatCurrency } from "@/lib/utils"
import { onWsEvent } from "@/lib/websocket"
import { Review } from "@/lib/types"
import toast from "react-hot-toast"
import ConfirmModal from "@/components/admin/ConfirmModal"
import { useCart } from "@/lib/store"
import type { Product } from "@/lib/types"

interface Order {
  id: string; total: number; status: string; deliveryPhoto?: string; paymentMethod: string; paymentProof?: string | null; createdAt: string
  items: Array<{ id: string; quantity: number; price: number; product: { id: string; name: string; image: string } }>
}

export default function OrdersPage() {
  const [token, setToken] = useState<string | null>(null)
  const [allOrders, setAllOrders] = useState<Order[]>([])
  const [page, setPage] = useState(1)
  const itemsPerPage = 5
  
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [confirmCompleteOrder, setConfirmCompleteOrder] = useState<Order | null>(null)
  const [cancelingOrder, setCancelingOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null)
  const [reviews, setReviews] = useState<Record<string, { rating: number; comment: string }>>({})
  const [submittingReviews, setSubmittingReviews] = useState(false)
  const [userReviews, setUserReviews] = useState<Set<string>>(new Set())
  const [paymentProofUpload, setPaymentProofUpload] = useState<{ orderId: string; file: File | null; uploading: boolean } | null>(null)
  const { addItem } = useCart()

  useEffect(() => {
    getSession().then(session => { if (session) setToken(session.token) })
  }, [])

  useEffect(() => {
    if (token) {
        Promise.all([
            api.orders.list(token).then(data => data.orders) as Promise<Order[]>,
            api.reviews.list(token).catch(() => []) as Promise<Review[]>
        ]).then(([o, r]) => { 
            setAllOrders(o); 
            setUserReviews(new Set(r.map((rev) => `${rev.orderId}:${rev.productId}`)));
            setLoading(false) 
        }).catch(() => setLoading(false))
    }
  }, [token])

  useEffect(() => {
    const unsub = onWsEvent("order_status", (data) => {
      const orderId = data.orderId as string
      if (!orderId) return
      setAllOrders(prev => prev.map(o =>
        o.id === orderId
          ? { ...o, status: data.status as string, paymentProof: data.paymentProof as string | null | undefined }
          : o
      ))
      toast.success(`Status pesanan #${orderId.slice(0, 8).toUpperCase()} berubah!`, { duration: 3000 })
    })
    return unsub
  }, [])

  const totalPages = Math.ceil(allOrders.length / itemsPerPage)
  const paginatedOrders = allOrders.slice((page - 1) * itemsPerPage, page * itemsPerPage)

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      pending: "bg-yellow-100 text-yellow-700",
      menunggu_konfirmasi: "bg-orange-100 text-orange-700",
      diproses: "bg-blue-100 text-blue-700",
      dikirim: "bg-indigo-100 text-indigo-700",
      selesai: "bg-green-100 text-green-700",
      dibatalkan: "bg-red-100 text-red-700",
    }
    const labels: Record<string, string> = {
      pending: "Menunggu Pembayaran",
      menunggu_konfirmasi: "Menunggu Konfirmasi",
      diproses: "Diproses",
      dikirim: "Dikirim",
      selesai: "Selesai",
      dibatalkan: "Dibatalkan",
    }
    return (
      <span className={`text-xs px-3 py-1 rounded-full ${map[status] || "bg-gray-100 text-gray-700"}`}>
        {labels[status] || status}
      </span>
    )
  }

  const paymentMethodLabel = (method: string) => {
    const map: Record<string, string> = {
      bank_transfer: "Transfer Bank",
      qris: "QRIS",
      cod: "COD",
    }
    return map[method] || method
  }

  const handleUploadPaymentProof = async (orderId: string) => {
    const state = paymentProofUpload
    if (!state?.file || !token) return
    setPaymentProofUpload(prev => prev ? { ...prev, uploading: true } : null)
    try {
      const url = await api.upload(state.file, token!)
      await api.orders.uploadPaymentProof(orderId, url, token)
      setAllOrders(prev => prev.map(o => o.id === orderId ? { ...o, paymentProof: url, status: "menunggu_konfirmasi" } : o))
      setPaymentProofUpload(null)
      toast.success("Bukti bayar berhasil diupload")
    } catch {
      toast.error("Gagal upload bukti bayar")
    }
  }

  const handleCompleteOrder = async () => {
    if (!confirmCompleteOrder || !token) return
    try {
      await api.orders.complete(confirmCompleteOrder.id, token)
      setAllOrders(prev => prev.map(o => o.id === confirmCompleteOrder.id ? { ...o, status: "selesai" } : o))
      setConfirmCompleteOrder(null)
      openReviewModalForOrder(confirmCompleteOrder)
      window.dispatchEvent(new Event("ordersChanged"))
    } catch {
      toast.error("Gagal menyelesaikan pesanan")
    }
  }

  const handleCancelOrder = async () => {
    if (!cancelingOrder || !token) return
    try {
      await api.orders.cancel(cancelingOrder.id, token)
      setAllOrders(prev => prev.map(o => o.id === cancelingOrder.id ? { ...o, status: "dibatalkan" } : o))
      setCancelingOrder(null)
      toast.success("Pesanan berhasil dibatalkan")
      window.dispatchEvent(new Event("ordersChanged"))
    } catch {
      toast.error("Gagal membatalkan pesanan")
    }
  }

  const openReviewModalForOrder = (order: Order) => {
    const initialReviews: Record<string, { rating: number; comment: string }> = {}
    const unreviewedItems = order.items.filter(item => !userReviews.has(`${order.id}:${item.product.id}`))
    if (unreviewedItems.length === 0) {
      toast("Semua produk sudah diulas")
      return
    }
    unreviewedItems.forEach(item => {
      initialReviews[item.product.id] = { rating: 5, comment: "" }
    })
    setReviews(initialReviews)
    setReviewOrder(order)
  }

  const handleSubmitReview = async () => {
    if (!reviewOrder || !token) return
    setSubmittingReviews(true)
    try {
      for (const [productId, data] of Object.entries(reviews)) {
        await api.reviews.create({ orderId: reviewOrder.id, productId, rating: data.rating, comment: data.comment || undefined }, token)
      }
      toast.success("Ulasan berhasil dikirim")
      const newReviewed = new Set(userReviews)
      Object.keys(reviews).forEach(pid => newReviewed.add(`${reviewOrder.id}:${pid}`))
      setUserReviews(newReviewed)
      setReviewOrder(null)
      setReviews({})
    } catch {
      toast.error("Gagal mengirim ulasan")
    } finally {
      setSubmittingReviews(false)
    }
  }

  const updateReview = (productId: string, field: "rating" | "comment", value: number | string) => {
    setReviews(prev => ({ ...prev, [productId]: { ...prev[productId], [field]: value } }))
  }

  const handleDownloadReceipt = async (orderId: string) => {
    if (!token) return
    try {
      const [order, store, profile] = await Promise.all([
        api.orders.get(orderId, token) as Promise<Record<string, unknown>>,
        api.settings.get(),
        api.account.profile.get(token).catch(() => null),
      ])
      const items = order.items as Array<{ quantity: number; price: number; product: { name: string } }>
      const profileName = profile?.name as string || ""
      const profilePhone = profile?.phone as string || ""
      const addressName = (order.addressName as string) || profileName || "-"
      const addressPhone = (order.addressPhone as string) || profilePhone || "-"
      const addressStreet = (order.addressStreet as string) || "-"
      const addressCity = (order.addressCity as string) || "-"
      const addressProvince = (order.addressProvince as string) || ""
      const addressPostal = (order.addressPostal as string) || ""
      const subtotal = (order.subtotal as number) || 0
      const shipping = (order.shipping as number) || 0
      const tax = (order.tax as number) || 0
      const discount = (order.discount as number) || 0
      const total = (order.total as number) || 0
      const promoCode = (order.promoCode as string) || null
      const paymentMethod = (order.paymentMethod as string) || "-"
      const createdAt = new Date(order.createdAt as string)

      const methodLabel: Record<string, string> = { bank_transfer: "Transfer Bank", qris: "QRIS", cod: "Cash on Delivery" }
      const fmtRp = (n: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n)

      const itemsHtml = items.map((item, i) => `
        <tr>
          <td style="padding:8px 0;border-bottom:1px solid #eee">${i + 1}</td>
          <td style="padding:8px 0;border-bottom:1px solid #eee">${item.product.name}</td>
          <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:center">${item.quantity}</td>
          <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right">${fmtRp(item.price)}</td>
          <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;font-weight:600">${fmtRp(item.price * item.quantity)}</td>
        </tr>
      `).join("")

      const html = `<!DOCTYPE html>
<html><head>
<meta charset="utf-8">
<title>Resi Pembelian - #${orderId.slice(0, 8).toUpperCase()}</title>
<style>
  @media print { body { margin: 0; } @page { margin: 15mm; } }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #333; padding: 24px; max-width: 700px; margin: 0 auto; }
  .header { text-align: center; border-bottom: 2px solid #2563eb; padding-bottom: 16px; margin-bottom: 20px; }
  .header h1 { font-size: 20px; color: #2563eb; margin-bottom: 4px; }
  .header p { font-size: 12px; color: #666; }
  .badge { display: inline-block; background: #dcfce7; color: #166534; padding: 3px 12px; border-radius: 20px; font-size: 11px; font-weight: 600; }
  .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
  .info-box { background: #f9fafb; border-radius: 8px; padding: 12px; }
  .info-box h3 { font-size: 11px; text-transform: uppercase; color: #999; margin-bottom: 6px; letter-spacing: 0.5px; }
  .info-box p { font-size: 13px; line-height: 1.6; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
  th { text-align: left; font-size: 11px; text-transform: uppercase; color: #999; padding: 8px 0; border-bottom: 2px solid #e5e7eb; letter-spacing: 0.5px; }
  th:nth-child(3), th:nth-child(4), th:nth-child(5) { text-align: right; }
  th:nth-child(3) { text-align: center; }
  .summary { margin-left: auto; width: 280px; }
  .summary-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; }
  .summary-row.total { border-top: 2px solid #2563eb; margin-top: 6px; padding-top: 10px; font-weight: 700; font-size: 16px; color: #2563eb; }
  .footer { text-align: center; margin-top: 24px; padding-top: 16px; border-top: 1px solid #eee; font-size: 11px; color: #999; }
  .btn-print { display: block; width: 100%; max-width: 200px; margin: 20px auto 0; padding: 10px; background: #2563eb; color: white; border: none; border-radius: 8px; font-size: 14px; cursor: pointer; }
  .btn-print:hover { background: #1d4ed8; }
  @media print { .btn-print { display: none; } }
</style>
</head><body>
  <div class="header">
    <h1>${store.storeName}</h1>
    <p>Resi Pembelian</p>
  </div>

  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
    <div>
      <p style="font-size:12px;color:#999">Nomor Pesanan</p>
      <p style="font-size:16px;font-weight:700">#${orderId.slice(0, 8).toUpperCase()}</p>
    </div>
    <span class="badge">SELESAI</span>
  </div>

  <div class="info-grid">
    <div class="info-box">
      <h3>Tanggal Pembelian</h3>
      <p>${createdAt.toLocaleDateString("id-ID", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
      <p style="font-size:11px;color:#999;margin-top:2px">${createdAt.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</p>
    </div>
    <div class="info-box">
      <h3>Metode Pembayaran</h3>
      <p>${methodLabel[paymentMethod] || paymentMethod}</p>
    </div>
    <div class="info-box">
      <h3>Penerima</h3>
      <p><strong>${addressName}</strong></p>
      <p>${addressPhone}</p>
      <p>${addressStreet}</p>
      <p>${addressCity}${addressProvince ? ", " + addressProvince : ""} ${addressPostal}</p>
    </div>
    <div class="info-box">
      <h3>Ringkasan</h3>
      <p>Item: ${items.length} produk</p>
      <p>Total: ${fmtRp(total)}</p>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:30px">#</th>
        <th>Produk</th>
        <th style="width:60px">Qty</th>
        <th style="width:100px">Harga</th>
        <th style="width:120px">Subtotal</th>
      </tr>
    </thead>
    <tbody>${itemsHtml}</tbody>
  </table>

  <div class="summary">
    <div class="summary-row"><span>Subtotal</span><span>${fmtRp(subtotal)}</span></div>
    <div class="summary-row"><span>Pengiriman</span><span>${fmtRp(shipping)}</span></div>
    <div class="summary-row"><span>Pajak</span><span>${fmtRp(tax)}</span></div>
    ${discount > 0 ? `<div class="summary-row"><span>Diskon${promoCode ? " (" + promoCode + ")" : ""}</span><span style="color:#dc2626">-${fmtRp(discount)}</span></div>` : ""}
    <div class="summary-row total"><span>Total Dibayar</span><span>${fmtRp(total)}</span></div>
  </div>

  <div class="footer">
    <p>Terima kasih telah berbelanja di ${store.storeName}.</p>
    <p>Resi ini dicetak pada ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}.</p>
  </div>

  <button class="btn-print" onclick="window.print()">Cetak / Simpan PDF</button>
</body></html>`

      const w = window.open("", "_blank")
      if (w) {
        w.document.write(html)
        w.document.close()
      }
    } catch {
      toast.error("Gagal memuat detail pesanan")
    }
  }

  if (loading) return <div className="text-center py-12">Memuat...</div>

  return (
    <div className="animate-fade-in-up">
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
        <h2 className="text-xl font-bold mb-6">Pesanan Saya</h2>
        {allOrders.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Package className="w-12 h-12 mx-auto mb-3" />
            <p>Belum ada pesanan</p>
          </div>
        ) : (
          <div className="space-y-4">
            {paginatedOrders.map((order) => (
              <div key={order.id} className="p-4 bg-gray-50 rounded-xl">
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold">#{order.id.slice(0, 8)}</p>
                      <p className="text-[11px] text-gray-400 mt-0.5">{paymentMethodLabel(order.paymentMethod)}</p>
                    </div>
                    <p className="font-bold text-blue-600">{formatCurrency(order.total)}</p>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <p className="text-xs text-gray-500">{new Date(order.createdAt).toLocaleDateString("id-ID", { year: "numeric", month: "long", day: "numeric" })}</p>
                    <div className="inline-block">{statusBadge(order.status)}</div>
                  </div>

                  <div className="flex justify-between items-start pt-1">
                    <div className="flex flex-col gap-1 items-start">
                      <button onClick={() => setSelectedOrder(order)} className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1">
                        Lihat Detail <ChevronRight className="w-3 h-3" />
                      </button>
                      {order.status === "pending" && (order.paymentMethod === "bank_transfer" || order.paymentMethod === "qris") && !order.paymentProof && (
                        <button onClick={() => setPaymentProofUpload({ orderId: order.id, file: null, uploading: false })} className="text-xs text-orange-600 hover:text-orange-700 flex items-center gap-1 font-medium">
                          <Upload className="w-3 h-3" /> Upload Bukti Bayar
                        </button>
                      )}
                      {order.status === "pending" && order.paymentProof && (
                        <button onClick={() => setPaymentProofUpload({ orderId: order.id, file: null, uploading: false })} className="text-xs text-red-600 hover:text-red-700 flex items-center gap-1 font-medium">
                          <Upload className="w-3 h-3" /> Upload Ulang (ditolak)
                        </button>
                      )}
                      {order.status === "menunggu_konfirmasi" && (
                        <button onClick={() => setPaymentProofUpload({ orderId: order.id, file: null, uploading: false })} className="text-xs text-orange-600 hover:text-orange-700 flex items-center gap-1 font-medium">
                          <Upload className="w-3 h-3" /> Ganti Bukti Bayar
                        </button>
                      )}
                      {order.status === "dikirim" && (
                        <button onClick={() => setConfirmCompleteOrder(order)} className="text-xs text-green-600 hover:text-green-700 flex items-center gap-1 font-medium">
                          <Shield className="w-3 h-3" /> Selesaikan Pengiriman
                        </button>
                      )}
                      {(order.status === "pending" || order.status === "menunggu_konfirmasi") && (
                        <button onClick={() => setCancelingOrder(order)} className="text-xs text-red-600 hover:text-red-700 flex items-center gap-1 font-medium">
                          <X className="w-3 h-3" /> Batalkan Pesanan
                        </button>
                      )}
                    </div>
                    <div className="flex flex-col gap-1 items-end">
                      {order.status === "selesai" && (
                        <>
                          <button onClick={() => handleDownloadReceipt(order.id)} className="text-xs text-emerald-600 hover:text-emerald-700 font-medium flex items-center gap-1.5">
                            <Download className="w-3.5 h-3.5" /> Download Resi
                          </button>
                          {order.items.some(item => !userReviews.has(`${order.id}:${item.product.id}`)) && (
                            <button onClick={() => openReviewModalForOrder(order)} className="text-xs text-yellow-600 hover:text-yellow-700 font-medium flex items-center gap-1.5">
                              <Star className="w-3.5 h-3.5" /> Beri Ulasan
                            </button>
                          )}
                          <button onClick={() => { order.items.forEach(item => addItem(item.product as Product)); toast.success("Ditambahkan ke keranjang") }} className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1.5">
                            <ShoppingBag className="w-3.5 h-3.5" /> Belanja Lagi
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
            
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-4 mt-6">
                <Button disabled={page === 1} onClick={() => setPage(page - 1)} variant="secondary" size="sm">Prev</Button>
                <span className="text-sm">Page {page} of {totalPages}</span>
                <Button disabled={page >= totalPages} onClick={() => setPage(page + 1)} variant="secondary" size="sm">Next</Button>
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* Review Modal */}
      {reviewOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4 p-6 relative animate-fade-in-up max-h-[90vh] overflow-y-auto">
            <button onClick={() => { setReviewOrder(null); setReviews({}) }} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            <h3 className="text-lg font-bold mb-4">Beri Ulasan</h3>
            <div className="space-y-4">
              {reviewOrder.items.filter(item => reviews[item.product.id]).map((item) => (
                <div key={item.id} className="p-4 bg-gray-50 rounded-xl">
                  <p className="font-medium text-sm mb-2">{item.product.name}</p>
                  <div className="flex gap-1 mb-2">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button key={star} type="button" onClick={() => updateReview(item.product.id, "rating", star)}>
                        <Star className={`w-6 h-6 ${star <= (reviews[item.product.id]?.rating || 5) ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`} />
                      </button>
                    ))}
                  </div>
                  <textarea placeholder="Ulasan (opsional)" value={reviews[item.product.id]?.comment || ""} onChange={e => updateReview(item.product.id, "comment", e.target.value)} rows={2} className="w-full px-3 py-2 border rounded-xl text-sm" />
                </div>
              ))}
            </div>
            <div className="flex gap-3 mt-6">
              <Button variant="outline" className="flex-1" onClick={() => { setReviewOrder(null); setReviews({}) }}>Nanti Saja</Button>
              <Button className="flex-1" onClick={handleSubmitReview} isLoading={submittingReviews}>Kirim</Button>
            </div>
          </div>
        </div>
      )}

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4 p-6 relative animate-fade-in-up max-h-[90vh] overflow-y-auto">
                <button onClick={() => setSelectedOrder(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
                    <X className="w-5 h-5" />
                </button>
                <h3 className="text-lg font-bold mb-4">Detail Pesanan</h3>
                {selectedOrder.items.map(item => (
                    <div key={item.id} className="flex gap-3 p-3 mb-2 bg-gray-50 rounded-xl">
                        <Image src={item.product.image} alt="" width={56} height={56} unoptimized className="w-14 h-14 object-cover rounded-lg" />
                        <div className="flex-1">
                            <p className="font-medium text-sm">{item.product.name}</p>
                            <p className="text-xs text-gray-500">{item.quantity} x {formatCurrency(item.price)}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
      )}
      {paymentProofUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md mx-4 p-6 relative animate-fade-in-up">
            <button onClick={() => setPaymentProofUpload(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            <h3 className="text-lg font-bold mb-4">Upload Bukti Bayar</h3>
            <p className="text-sm text-gray-500 mb-4">Upload foto bukti transfer atau screenshot pembayaran QRIS.</p>
            <input type="file" accept="image/*" onChange={e => {
              const file = e.target.files?.[0]
              if (file) setPaymentProofUpload(prev => prev ? { ...prev, file } : null)
            }} className="w-full p-2 border border-gray-200 rounded-xl mb-4" />
            {paymentProofUpload.file && (
              <div className="mb-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={URL.createObjectURL(paymentProofUpload.file)} alt="Preview" className="w-full h-48 object-contain rounded-xl bg-gray-50" />
              </div>
            )}
            <Button
              variant="primary"
              className="w-full"
              disabled={!paymentProofUpload.file || paymentProofUpload.uploading}
              isLoading={paymentProofUpload.uploading}
              onClick={() => handleUploadPaymentProof(paymentProofUpload.orderId)}
            >
              Upload
            </Button>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!confirmCompleteOrder}
        onClose={() => setConfirmCompleteOrder(null)}
        onConfirm={handleCompleteOrder}
        title="Konfirmasi Penyelesaian"
        message="Apakah pesanan sudah diterima?"
        confirmLabel="Ya, Selesaikan"
      />
      <ConfirmModal
        isOpen={!!cancelingOrder}
        onClose={() => setCancelingOrder(null)}
        onConfirm={handleCancelOrder}
        title="Batalkan Pesanan"
        message="Apakah Anda yakin ingin membatalkan pesanan ini? Tindakan ini tidak dapat dibatalkan."
        confirmLabel="Ya, Batalkan"
        confirmClass="bg-red-600 hover:bg-red-700"
      />
    </div>
  )
}
