"use client"
import { useState, useEffect } from "react"
import { api } from "@/lib/api"
import { ArrowLeft, ChevronDown, ShoppingCart, CreditCard, Truck, RotateCcw, User, HelpCircle } from "lucide-react"
import Link from "next/link"

const faqData = [
  {
    icon: ShoppingCart,
    color: "bg-blue-100 text-blue-600",
    category: "Pemesanan",
    items: [
      {
        q: "Bagaimana cara memesan produk?",
        a: "Pilih produk yang diinginkan, klik 'Tambah ke Keranjang', lalu lanjutkan ke halaman checkout. Isi alamat pengiriman dan pilih metode pembayaran, kemudian konfirmasi pesanan.",
      },
      {
        q: "Apakah saya perlu mendaftar akun untuk berbelanja?",
        a: "Ya, Anda perlu mendaftar akun untuk melakukan pemesanan. Pendaftaran gratis dan hanya membutuhkan nama, email, dan kata sandi.",
      },
      {
        q: "Bisakah saya membatalkan pesanan?",
        a: "Pesanan dapat dibatalkan selama status masih 'Menunggu'. Silakan hubungi customer service kami untuk pembatalan.",
      },
    ],
  },
  {
    icon: CreditCard,
    color: "bg-green-100 text-green-600",
    category: "Pembayaran",
    items: [
      {
        q: "Apa saja metode pembayaran yang tersedia?",
        a: "Kami menerima pembayaran melalui transfer bank (BCA, Mandiri, BRI, BNI), GoPay, OVO, dan DANA.",
      },
      {
        q: "Apakah pembayaran bisa dicicil?",
        a: "Saat ini kami belum menyediakan fitur cicilan. Pembayaran harus dilakukan secara penuh saat pemesanan.",
      },
      {
        q: "Berapa lama konfirmasi pembayaran?",
        a: "Konfirmasi pembayaran akan diproses maksimal 1×24 jam setelah bukti transfer diterima.",
      },
    ],
  },
  {
    icon: Truck,
    color: "bg-orange-100 text-orange-600",
    category: "Pengiriman",
    items: [
      {
        q: "Berapa lama pengiriman?",
        a: "Estimasi pengiriman bervariasi tergantung lokasi: Jabodetabek 1–2 hari, Pulau Jawa 2–4 hari, dan Luar Jawa 3–7 hari kerja.",
      },
      {
        q: "Apakah ada gratis ongkir?",
        a: "Ya, kami memberikan gratis ongkir untuk pembelian minimal Rp200.000 di wilayah Jabodetabek.",
      },
      {
        q: "Bagaimana cara melacak pesanan?",
        a: "Anda dapat melacak pesanan melalui halaman Lacak Pesanan dengan memasukkan ID pesanan yang dikirimkan melalui email.",
      },
    ],
  },
  {
    icon: RotateCcw,
    color: "bg-purple-100 text-purple-600",
    category: "Retur & Refund",
    items: [
      {
        q: "Bagaimana jika barang rusak atau salah?",
        a: "Silakan ajukan retur maksimal 7 hari setelah barang diterima. Kami akan mengganti atau mengembalikan dana Anda.",
      },
      {
        q: "Berapa lama proses refund?",
        a: "Dana akan dikembalikan maksimal 1×24 jam setelah barang retur diterima dan diperiksa.",
      },
    ],
  },
  {
    icon: User,
    color: "bg-red-100 text-red-600",
    category: "Akun",
    items: [
      {
        q: "Bagaimana cara mengubah data akun?",
        a: "Masuk ke halaman Akun Saya, pilih menu 'Profil' untuk mengubah nama, email, atau nomor telepon.",
      },
      {
        q: "Lupa kata sandi?",
        a: "Klik 'Lupa Kata Sandi' di halaman login. Kami akan mengirimkan tautan reset ke email Anda.",
      },
    ],
  },
  {
    icon: HelpCircle,
    color: "bg-indigo-100 text-indigo-600",
    category: "Lainnya",
    items: [
      {
        q: "Bagaimana cara menghubungi customer service?",
        a: "",
      },
    ],
  },
]

export default function FaqPage() {
  const [storeName, setStoreName] = useState("MyShop")
  const [contactEmail, setContactEmail] = useState("support@myshop.id")
  const [contactPhone, setContactPhone] = useState("+62 812 3456 7890")
  const [openIndex, setOpenIndex] = useState<Record<string, boolean>>({})

  useEffect(() => {
    api.settings.get().then(s => {
      setStoreName(s.storeName)
      setContactEmail(s.contactEmail)
      setContactPhone(s.contactPhone)
    })
  }, [])

  const toggle = (catIdx: number, itemIdx: number) => {
    const key = `${catIdx}-${itemIdx}`
    setOpenIndex(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const faqs = faqData.map(cat => ({
    ...cat,
    items: cat.items.map(item =>
      item.q === "Bagaimana cara menghubungi customer service?"
        ? { ...item, a: `Anda dapat menghubungi kami melalui email ${contactEmail} atau WhatsApp ${contactPhone} pada jam operasional Senin–Jumat 08.00–17.00 WIB.` }
        : item
    ),
  }))

  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-blue-600 mb-6">
        <ArrowLeft className="w-4 h-4" /> Kembali
      </Link>

      <h1 className="text-3xl font-bold mb-2">FAQ</h1>
      <p className="text-sm text-gray-500 mb-8">{storeName} — Pertanyaan yang Sering Diajukan</p>

      <div className="space-y-8">
        {faqs.map((cat, catIdx) => (
          <div key={cat.category}>
            <div className="flex items-center gap-2 mb-3">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${cat.color}`}>
                <cat.icon className="w-4 h-4" />
              </div>
              <h2 className="font-semibold text-lg">{cat.category}</h2>
            </div>
            <div className="space-y-2">
              {cat.items.map((item, itemIdx) => {
                const key = `${catIdx}-${itemIdx}`
                const isOpen = openIndex[key]
                return (
                  <div key={itemIdx} className="border rounded-xl overflow-hidden">
                    <button
                      onClick={() => toggle(catIdx, itemIdx)}
                      className="w-full flex items-center justify-between p-4 text-left text-sm font-medium hover:bg-gray-50 transition"
                    >
                      <span>{item.q}</span>
                      <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 text-sm text-gray-600 leading-relaxed border-t pt-3">
                        {item.a}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
