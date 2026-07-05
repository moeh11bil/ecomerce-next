"use client"
import { Suspense } from "react"
import { useCart } from "@/lib/store"
import { formatCurrency } from "@/lib/utils"
import { Button } from "@/components/ui/Button"
import Link from "next/link"
import { ArrowLeft, ArrowRight, ShoppingBag, Truck, CreditCard, MapPin, User, CheckCircle, Tag } from "lucide-react"
import { useState, useEffect, useRef } from "react"
import Image from "next/image"
import { useSearchParams, useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { getSession } from "@/actions/session"
import { api } from "@/lib/api"
import { Address } from "@/lib/types"
import { generatePaymentCode } from "@/lib/utils"

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Memuat...</div>}>
      <CheckoutForm />
    </Suspense>
  )
}

function CheckoutForm() {
  const { items, total, clearCart } = useCart()
  const [step, setStep] = useState(1)
  const [token, setToken] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    postalCode: "",
    paymentMethod: "bank_transfer"
  })
  const [isSubmitting] = useState(false)
  const [createdOrderId, setCreatedOrderId] = useState<string | null>(null)
  const [paymentFile, setPaymentFile] = useState<File | null>(null)
  const [uploadingProof, setUploadingProof] = useState(false)
  const [proofUploaded, setProofUploaded] = useState(false)
  const [autoDiscount, setAutoDiscount] = useState(0)
  const [codeDiscount, setCodeDiscount] = useState(0)
  const [promoApplied, setPromoApplied] = useState(false)
  const [promoInput, setPromoInput] = useState("")
  const searchParams = useSearchParams()
  const router = useRouter()

  const [taxEnabled, setTaxEnabled] = useState(true)
  const [taxRate, setTaxRate] = useState(11)
  const [shippingFlatRate, setShippingFlatRate] = useState(20000)
  const [shippingFreeMin, setShippingFreeMin] = useState(100000)
  const [bankList, setBankList] = useState<Array<{ name: string; account: string; accountName: string }>>([])
  const [qrisImage, setQrisImage] = useState("")
  const discount = autoDiscount + codeDiscount

  useEffect(() => {
    getSession().then(s => {
      if (s) {
        setToken(s.token)
        api.auth.me(s.token).then(user => {
          if (user.role === "admin") {
            toast.error("Admin tidak dapat melakukan transaksi")
            router.push("/admin")
          }
        }).catch(() => {})
      }
    })
    api.settings.get().then(s => {
      setTaxEnabled(s.taxEnabled)
      setTaxRate(s.taxRate)
      setShippingFlatRate(s.shippingFlatRate)
      setShippingFreeMin(s.shippingFreeMin)
      try { setBankList(JSON.parse(s.bankAccounts || "[]")) } catch { setBankList([]) }
      setQrisImage(s.qrisImage)
    }).catch(() => {})
  }, [router])

  const promoProcessed = useRef(false)
  useEffect(() => {
    const promo = searchParams.get("promoCode")
    if (promo && !promoProcessed.current) {
      promoProcessed.current = true
      setPromoInput(promo)
      api.promos.validate(promo, items.map(i => ({ productId: i.id, price: i.price, quantity: i.quantity }))).then(res => {
        if (res.valid && res.discount !== undefined) {
          setCodeDiscount(res.discount)
          setPromoApplied(true)
          toast.success(`Diskon ${res.promo?.discount} diterapkan!`)
        }
      }).catch(() => {})
    }
  }, [searchParams, items])

  // Auto-apply product-specific promos (no code needed)
  useEffect(() => {
    if (items.length === 0) return
    let total = 0
    api.promos.active().then(data => {
      for (const promo of data.promos) {
        if (promo.productIds.length === 0) continue
        const matchingItems = items.filter(i => promo.productIds.includes(i.id))
        if (matchingItems.length > 0) {
          const sub = matchingItems.reduce((sum, i) => sum + i.price * i.quantity, 0)
          const pct = parseFloat(promo.discount.replace("%", "")) / 100
          total += Math.round(sub * pct)
        }
      }
      setAutoDiscount(total)
    }).catch(() => {})
  }, [items])

  useEffect(() => {
    if (!token) return
    Promise.all([
      api.account.profile.get(token).catch(() => null),
      api.account.addresses.list(token).catch(() => [] as Address[]),
    ]).then(([profile, addresses]) => {
      const primary = Array.isArray(addresses) ? addresses.find(a => a.isPrimary) : null
      setFormData(f => ({
        ...f,
        name: profile?.name || f.name,
        email: profile?.email || f.email,
        phone: profile?.phone || f.phone,
        address: primary?.street || f.address,
        city: primary?.city || f.city,
        postalCode: primary?.postalCode || f.postalCode,
      }))
    })
  }, [token])

  const subtotal = total()
  const taxableAmount = Math.max(0, subtotal - discount)
  const shipping = shippingFreeMin > 0 && subtotal >= shippingFreeMin ? 0 : shippingFlatRate
  const tax = taxEnabled ? Math.round(taxableAmount * taxRate / 100) : 0
  const grandTotal = taxableAmount + shipping + tax

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const applyPromoCheckout = async () => {
    if (!promoInput) return
    try {
      const result = await api.promos.validate(promoInput, items.map(i => ({ productId: i.id, price: i.price, quantity: i.quantity })))
      if (result.valid && result.discount !== undefined) {
        setCodeDiscount(result.discount)
        setPromoApplied(true)
        toast.success(`Diskon ${result.promo?.discount} berhasil!`)
      } else {
        toast.error(result.error || "Kode promo tidak valid")
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Kode promo tidak valid")
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) { toast.error("Silakan login terlebih dahulu"); return }
    if (items.length === 0) { toast.error("Keranjang kosong"); return }
    setStep(3)
    try {
      const order = await api.orders.create(
        items.map(item => ({ productId: item.id, quantity: item.quantity, price: item.price })),
        formData.paymentMethod,
        token,
        promoApplied ? promoInput.toUpperCase() : undefined,
        undefined,
        { name: formData.name, phone: formData.phone, street: formData.address, city: formData.city, postalCode: formData.postalCode },
        taxableAmount,
        shipping,
        tax
      )
      setCreatedOrderId(order.id)
      clearCart()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal membuat pesanan")
    }
  }

  const handleUploadProof = async () => {
    if (!paymentFile || !createdOrderId || !token) return
    setUploadingProof(true)
    try {
      const url = await api.upload(paymentFile, token)
      await api.orders.uploadPaymentProof(createdOrderId, url, token)
      setProofUploaded(true)
      toast.success("Bukti bayar berhasil diupload")
    } catch {
      toast.error("Gagal upload bukti bayar")
    } finally {
      setUploadingProof(false)
    }
  }

  if (items.length === 0 && step !== 3) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center py-12 max-w-md mx-auto">
          <div className="w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
            <ShoppingBag className="w-12 h-12 text-gray-400" />
          </div>
          <h1 className="text-2xl font-bold mb-3">Keranjang Kosong</h1>
          <p className="text-gray-500 mb-6">Tambahkan produk sebelum checkout.</p>
          <Link href="/products">
            <Button variant="primary">Lihat Produk</Button>
          </Link>
        </div>
      </div>
    )
  }

  if (step === 3) {
    const isNeedPayment = formData.paymentMethod === "bank_transfer" || formData.paymentMethod === "qris"
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="py-8 max-w-lg mx-auto px-4 w-full">
          {!createdOrderId ? (
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-gray-500">Membuat pesanan...</p>
            </div>
          ) : proofUploaded ? (
            <div className="text-center">
              <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-12 h-12 text-green-600" />
              </div>
              <h1 className="text-3xl font-bold mb-2 text-green-600">Bukti Terkirim!</h1>
              <p className="text-gray-500 mb-1">ID Pesanan: <span className="font-mono font-bold text-gray-800">{createdOrderId.slice(0, 8).toUpperCase()}</span></p>
              <p className="text-sm text-gray-500 mb-6">Bukti bayar akan segera dikonfirmasi oleh admin.</p>
              <div className="flex flex-col gap-2">
                <Link href="/account/orders">
                  <Button variant="primary" className="w-full">Lihat Pesanan Saya</Button>
                </Link>
                <Link href="/products">
                  <Button variant="outline" className="w-full">Lanjut Belanja</Button>
                </Link>
              </div>
            </div>
          ) : (
            <div>
              <div className="text-center mb-6">
                <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-12 h-12 text-green-600" />
                </div>
                <h1 className="text-2xl font-bold text-green-600">Pesanan Dibuat!</h1>
                <p className="text-gray-500 mt-1">ID Pesanan: <span className="font-mono font-bold text-gray-800">{createdOrderId?.slice(0, 8).toUpperCase()}</span></p>
              </div>

              {isNeedPayment && createdOrderId && (() => {
                const { uniqueCode, transferAmount } = generatePaymentCode(grandTotal, createdOrderId)
                return (
                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
                    <p className="text-sm font-semibold text-blue-800 mb-3">📋 Silakan lakukan pembayaran ke:</p>

                    <div className="bg-white rounded-lg p-4 border-2 border-blue-300 mb-3 text-center">
                      <p className="text-xs text-gray-500 mb-1">Total yang harus dibayar</p>
                      <p className="text-2xl font-bold text-blue-700">{formatCurrency(transferAmount)}</p>
                      <p className="text-xs text-red-500 font-semibold mt-1">Termasuk kode unik: +{uniqueCode}</p>
                    </div>

                    {formData.paymentMethod === "bank_transfer" ? (
                      <div className="text-sm text-blue-700 space-y-2">
                        {bankList.map((bank, i) => (
                          <div key={i} className="bg-white rounded-lg p-3 border border-blue-100">
                            <p className="text-xs text-blue-500">{bank.name}</p>
                            <p className="font-bold text-base">{bank.account}</p>
                            <p className="text-xs">a.n. {bank.accountName}</p>
                          </div>
                        ))}
                        {bankList.length === 0 && <p className="text-xs text-gray-400">Belum ada rekening bank yang ditambahkan</p>}
                        <p className="text-xs text-blue-600 font-medium mt-2 bg-blue-100 rounded-lg p-2">💡 Transfer tepat sesuai nominal termasuk kode unik agar pembayaran otomatis terdeteksi.</p>
                      </div>
                    ) : (
                      <div className="text-sm text-blue-700 text-center">
                        <div className="bg-white rounded-lg p-4 border border-blue-100 inline-block mx-auto">
                          {qrisImage ? (
                            <Image src={qrisImage} alt="QRIS" width={192} height={192} unoptimized className="w-48 h-48 object-contain rounded-lg mx-auto mb-2" />
                          ) : (
                            <div className="w-48 h-48 bg-gray-100 rounded-lg mx-auto mb-2 flex items-center justify-center text-gray-500 text-xs flex-col gap-1">
                              <CreditCard className="w-10 h-10 text-blue-300" />
                              <span>QRIS</span>
                            </div>
                          )}
                          <p className="text-xs">Scan menggunakan GoPay, OVO, Dana, LinkAja, atau M-Banking</p>
                        </div>
                        <p className="text-xs text-blue-600 font-medium mt-2 bg-blue-100 rounded-lg p-2">Masukkan nominal <strong>{formatCurrency(transferAmount)}</strong> saat scan QR.</p>
                      </div>
                    )}
                  </div>

                  <div className="bg-white border border-gray-200 rounded-xl p-5">
                    <p className="text-sm font-semibold text-gray-800 mb-3">📤 Upload Bukti Bayar</p>
                    <p className="text-xs text-gray-500 mb-3">Upload foto bukti transfer atau screenshot pembayaran.</p>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={e => setPaymentFile(e.target.files?.[0] || null)}
                      className="w-full p-2 border border-gray-200 rounded-xl text-sm mb-3"
                    />
                    {paymentFile && (
                      <div className="mb-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={URL.createObjectURL(paymentFile)} alt="Preview" className="w-full h-40 object-contain rounded-xl bg-gray-50" />
                      </div>
                    )}
                    <Button
                      variant="primary"
                      className="w-full"
                      disabled={!paymentFile || uploadingProof}
                      isLoading={uploadingProof}
                      onClick={handleUploadProof}
                    >
                      Kirim Bukti Bayar
                    </Button>
                  </div>

                  <div className="flex gap-2">
                    <Link href="/account/orders" className="flex-1">
                      <Button variant="outline" className="w-full">Nanti Saja</Button>
                    </Link>
                    <Link href="/products" className="flex-1">
                      <Button variant="ghost" className="w-full">Lanjut Belanja</Button>
                    </Link>
                  </div>
                </div>
              )})()}

              {!isNeedPayment && (
                <div className="text-center mt-4">
                  <p className="text-sm text-gray-500 mb-4">Pesanan akan segera diproses.</p>
                  <div className="flex flex-col gap-2">
                    <Link href="/account/orders">
                      <Button variant="primary" className="w-full">Lihat Pesanan Saya</Button>
                    </Link>
                    <Link href="/products">
                      <Button variant="outline" className="w-full">Lanjut Belanja</Button>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Progress Stepper */}
      <div className="max-w-2xl mx-auto mb-10">
        <div className="flex items-center justify-between">
          <div className="flex flex-col items-center">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${step >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
              1
            </div>
            <span className="text-xs mt-2 text-gray-600">Alamat</span>
          </div>
          <div className={`flex-1 h-1 mx-4 ${step >= 2 ? 'bg-blue-600' : 'bg-gray-200'}`} />
          <div className="flex flex-col items-center">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${step >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
              2
            </div>
            <span className="text-xs mt-2 text-gray-600">Pembayaran</span>
          </div>
          <div className={`flex-1 h-1 mx-4 ${step >= 3 ? 'bg-blue-600' : 'bg-gray-200'}`} />
          <div className="flex flex-col items-center">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${step >= 3 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
              3
            </div>
            <span className="text-xs mt-2 text-gray-600">Selesai</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Main Form */}
        <div className="flex-1">
          <Link href="/cart" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600 mb-6 group">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition" /> Kembali ke Keranjang
          </Link>

          <form onSubmit={handleSubmit}>
            {step === 1 && (
              <div className="space-y-6 animate-fade-in-up">
                <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                  <h2 className="text-xl font-bold mb-5 flex items-center gap-2">
                    <User className="w-5 h-5 text-blue-600" />
                    Informasi Pribadi
                  </h2>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Nama Lengkap</label>
                      <input
                        type="text"
                        name="name"
                        required
                        value={formData.name}
                        onChange={handleInputChange}
                        placeholder="John Doe"
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                      <input
                        type="email"
                        name="email"
                        required
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="john@example.com"
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">No. Telepon</label>
                      <input
                        type="tel"
                        name="phone"
                        required
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="0812 3456 7890"
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                  <h2 className="text-xl font-bold mb-5 flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-blue-600" />
                    Alamat Pengiriman
                  </h2>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Alamat Lengkap</label>
                      <input
                        type="text"
                        name="address"
                        required
                        value={formData.address}
                        onChange={handleInputChange}
                        placeholder="Jl. Contoh No. 123"
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                      />
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Kota</label>
                        <input
                          type="text"
                          name="city"
                          required
                          value={formData.city}
                          onChange={handleInputChange}
                          placeholder="Jakarta"
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Kode Pos</label>
                        <input
                          type="text"
                          name="postalCode"
                          required
                          value={formData.postalCode}
                          onChange={handleInputChange}
                          placeholder="12345"
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <Button type="button" onClick={() => setStep(2)} className="w-full">
                  Lanjut ke Pembayaran <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6 animate-fade-in-up">
                <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
                  <h2 className="text-xl font-bold mb-5 flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-blue-600" />
                    Metode Pembayaran
                  </h2>
                  
                  <div className="space-y-3">
                    {[
                      { value: "bank_transfer", label: "Transfer Bank (BCA/Mandiri/BNI)", icon: "🏦" },
                      { value: "qris", label: "QRIS", icon: "📱" },
                      { value: "cod", label: "Bayar di Tempat (COD)", icon: "💰" }
                    ].map((method) => (
                      <label key={method.value} className="flex items-center gap-4 p-4 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50 transition">
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={method.value}
                          checked={formData.paymentMethod === method.value}
                          onChange={handleInputChange}
                          className="w-4 h-4 text-blue-600"
                        />
                        <span className="text-xl">{method.icon}</span>
                        <span className="text-sm font-medium">{method.label}</span>
                      </label>
                    ))}
                  </div>

                  {formData.paymentMethod === "bank_transfer" && (
                    <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-xl">
                      <p className="text-sm font-semibold text-blue-800 mb-2">Instruksi Pembayaran:</p>
                      <ol className="text-sm text-blue-700 space-y-1 list-decimal ml-4">
                        <li>Catat ID pesanan setelah checkout</li>
                        <li>Transfer ke rekening BCA: <strong>123 456 7890</strong> a.n. MyShop</li>
                        <li>Transfer ke rekening Mandiri: <strong>987 654 3210</strong> a.n. MyShop</li>
                        <li>Transfer ke rekening BNI: <strong>555 666 7777</strong> a.n. MyShop</li>
                        <li>Upload bukti transfer di halaman Pesanan Saya</li>
                      </ol>
                    </div>
                  )}

                  {formData.paymentMethod === "qris" && (
                    <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-xl">
                      <p className="text-sm font-semibold text-blue-800 mb-2">Instruksi Pembayaran QRIS:</p>
                      <ol className="text-sm text-blue-700 space-y-1 list-decimal ml-4">
                        <li>Catat ID pesanan setelah checkout</li>
                        <li>Scan QR Code berikut menggunakan aplikasi perbankan atau e-wallet</li>
                        <li>Upload bukti bayar di halaman Pesanan Saya</li>
                      </ol>
                    </div>
                  )}
                </div>

                <div className="flex gap-4">
                  <Button type="button" variant="outline" onClick={() => setStep(1)}>
                    Kembali
                  </Button>
                  <Button type="submit" variant="primary" isLoading={isSubmitting} className="flex-1">
                    Buat Pesanan
                  </Button>
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Order Summary Sidebar */}
        <div className="lg:w-96">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm sticky top-24">
            <h2 className="font-bold text-lg mb-4">Ringkasan Pesanan</h2>
            
            {/* Items preview */}
            <div className="space-y-3 max-h-64 overflow-y-auto mb-4">
              {items.map((item) => (
                <div key={item.id} className="flex gap-3 text-sm">
                  <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden relative shrink-0">
                    <Image src={item.image} alt={item.name} fill className="object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{item.name}</p>
                    <p className="text-gray-500 text-xs">{item.quantity}x {formatCurrency(item.price)}</p>
                  </div>
                  <span className="font-medium">{formatCurrency(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>
            
            {/* Promo Code */}
            <div className="mb-4">
              <label className="text-sm font-medium text-gray-700 mb-2 block">Kode Promo</label>
              <div className="flex gap-2">
                <input type="text" value={promoInput} onChange={e => setPromoInput(e.target.value.toUpperCase())} placeholder="Masukkan kode promo" disabled={promoApplied}
                  className="flex-1 px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm disabled:bg-gray-100" />
                {promoApplied ? (
                  <Button variant="ghost" size="sm" onClick={() => { setPromoApplied(false); setCodeDiscount(0); setPromoInput("") }} className="text-red-600">Hapus</Button>
                ) : (
                  <Button variant="outline" onClick={applyPromoCheckout} size="sm"><Tag className="w-3 h-3 mr-1" /> Pakai</Button>
                )}
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Ongkos Kirim</span>
                <span>{shipping === 0 ? "Gratis" : formatCurrency(shipping)}</span>
              </div>
              <div className="flex justify-between text-sm">
                  <span className="text-gray-600">PPN {taxRate}%</span>
                <span>{formatCurrency(tax)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Diskon</span>
                  <span>-{formatCurrency(discount)}</span>
                </div>
              )}
              <div className="border-t border-gray-100 pt-3 mt-3">
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span className="text-blue-600">{formatCurrency(grandTotal)}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-100">
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Truck className="w-3 h-3" />
                <span>Pengiriman estimasi 2-3 hari kerja</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}