"use client"
import { useState, useEffect } from "react"
import { api } from "@/lib/api"
import { ArrowLeft, FileText, ShoppingCart, CreditCard, RotateCcw, Truck, AlertTriangle, Scale } from "lucide-react"
import Link from "next/link"

export default function TermsPage() {
  const [storeName, setStoreName] = useState("MyShop")

  useEffect(() => {
    api.settings.get().then(s => setStoreName(s.storeName))
  }, [])

  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-blue-600 mb-6">
        <ArrowLeft className="w-4 h-4" /> Kembali
      </Link>

      <h1 className="text-3xl font-bold mb-2">Syarat & Ketentuan</h1>
      <p className="text-sm text-gray-500 mb-8">{storeName} — Ketentuan Penggunaan Layanan</p>

      <div className="space-y-6">
        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
              <FileText className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Penerimaan Ketentuan</h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                Dengan mengakses dan menggunakan {storeName}, Anda menyetujui seluruh syarat 
                dan ketentuan yang berlaku. Jika Anda tidak setuju dengan ketentuan ini, 
                mohon untuk tidak menggunakan layanan kami.
              </p>
            </div>
          </div>
        </div>

        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
              <ShoppingCart className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Pemesanan & Pembelian</h2>
              <ul className="text-sm text-gray-600 leading-relaxed space-y-1 list-disc pl-5 mt-2">
                <li>Setiap pesanan merupakan penawaran dari Anda untuk membeli produk sesuai ketentuan</li>
                <li>Harga yang tercantum dapat berubah sewaktu-waktu tanpa pemberitahuan terlebih dahulu</li>
                <li>Pesanan baru dianggap sah setelah pembayaran dikonfirmasi oleh sistem</li>
                <li>Kami berhak membatalkan pesanan jika produk habis atau terjadi kesalahan harga</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
              <CreditCard className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Pembayaran</h2>
              <ul className="text-sm text-gray-600 leading-relaxed space-y-1 list-disc pl-5 mt-2">
                <li>Pembayaran dapat dilakukan melalui transfer bank atau Cash on Delivery (COD)</li>
                <li>Untuk transfer bank, pembayaran harus dilakukan dalam waktu 24 jam setelah pesanan</li>
                <li>Pesanan yang tidak dibayar dalam waktu yang ditentukan akan dibatalkan otomatis</li>
                <li>Bukti pembayaran harus diunggah untuk verifikasi oleh admin</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
              <Truck className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Pengiriman</h2>
              <ul className="text-sm text-gray-600 leading-relaxed space-y-1 list-disc pl-5 mt-2">
                <li>Pengiriman dilakukan setelah pesanan dikonfirmasi dan pembayaran diverifikasi</li>
                <li>Estimasi waktu pengiriman bergantung pada lokasi dan jasa pengiriman yang dipilih</li>
                <li>Risiko kerusakan selama pengiriman menjadi tanggung jawab jasa pengiriman</li>
                <li>Pelacakan pesanan dapat dilakukan melalui fitur &quot;Lacak Pesanan&quot; di website</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
              <RotateCcw className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Pembatalan & Pengembalian</h2>
              <ul className="text-sm text-gray-600 leading-relaxed space-y-1 list-disc pl-5 mt-2">
                <li>Pembatalan hanya dapat dilakukan untuk pesanan dengan status &quot;pending&quot; atau &quot;menunggu konfirmasi&quot;</li>
                <li>Pengembalian dana akan diproses dalam waktu 3-7 hari kerja setelah pembatalan disetujui</li>
                <li>Produk yang rusak atau cacat dapat dikembalikan maksimal 7 hari setelah diterima</li>
                <li>Produk harus dalam kondisi asli dan kemasan utuh untuk dapat dikembalikan</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Pembatasan Tanggung Jawab</h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                {storeName} tidak bertanggung jawab atas kerugian tidak langsung, insidental, 
                atau konsekuensial yang timbul dari penggunaan layanan kami. Kami berusaha 
                memberikan informasi produk seakurat mungkin, namun tidak menjamin ketepatan 
                seluruh deskripsi dan gambar produk.
              </p>
            </div>
          </div>
        </div>

        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
              <Scale className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Hukum yang Berlaku</h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                Syarat dan ketentuan ini tunduk pada hukum Republik Indonesia. Setiap sengketa 
                yang timbul akan diselesaikan secara musyawarah terlebih dahulu. Jika tidak 
                tercapai kesepakatan, akan diselesaikan melalui pengadilan yang berwenang.
              </p>
            </div>
          </div>
        </div>
      </div>

      <p className="text-xs text-gray-400 mt-8">
        Syarat dan ketentuan ini terakhir diperbarui pada 1 Januari 2026. 
        {storeName} berhak mengubah ketentuan ini sewaktu-waktu dengan pemberitahuan melalui website.
      </p>
    </div>
  )
}
