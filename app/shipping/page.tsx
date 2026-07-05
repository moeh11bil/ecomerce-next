"use client"
import { useState, useEffect } from "react"
import { api } from "@/lib/api"
import { ArrowLeft, Package, Truck, Clock, MapPin, Shield } from "lucide-react"
import Link from "next/link"

export default function ShippingPage() {
  const [storeName, setStoreName] = useState("MyShop")

  useEffect(() => {
    api.settings.get().then(s => setStoreName(s.storeName))
  }, [])

  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-blue-600 mb-6">
        <ArrowLeft className="w-4 h-4" /> Kembali
      </Link>

      <h1 className="text-3xl font-bold mb-2">Info Pengiriman</h1>
      <p className="text-sm text-gray-500 mb-8">{storeName} — Ketentuan & Layanan Pengiriman</p>

      <div className="space-y-6">
        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
              <Truck className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Kurir Pengiriman</h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                Kami bekerja sama dengan berbagai jasa kurir terpercaya seperti <strong>JNE</strong>, 
                <strong> J&T</strong>, <strong>SiCepat</strong>, dan <strong>Anteraja</strong>. 
                Pemilihan kurir dapat disesuaikan dengan kebutuhan dan lokasi pengiriman.
              </p>
            </div>
          </div>
        </div>

        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
              <Clock className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Estimasi Waktu</h2>
              <div className="text-sm text-gray-600 leading-relaxed mt-2 space-y-1">
                <p><strong>Jabodetabek:</strong> 1–2 hari kerja</p>
                <p><strong>Pulau Jawa:</strong> 2–4 hari kerja</p>
                <p><strong>Luar Jawa:</strong> 3–7 hari kerja</p>
                <p className="text-gray-400 text-xs mt-2">
                  *Estimasi dihitung sejak pesanan diproses, bukan sejak pemesanan.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
              <MapPin className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Wilayah Pengiriman</h2>
              <p className="text-sm text-gray-600 leading-relaxed mt-2">
                Saat ini kami melayani pengiriman ke <strong>seluruh wilayah Indonesia</strong>, 
                termasuk daerah terpencil. Untuk wilayah tertentu, mungkin dikenakan biaya tambahan 
                atau estimasi waktu yang lebih lama.
              </p>
            </div>
          </div>
        </div>

        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
              <Package className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Biaya Pengiriman</h2>
              <p className="text-sm text-gray-600 leading-relaxed mt-2">
                Biaya pengiriman dihitung berdasarkan <strong>berat</strong> dan <strong>tujuan</strong> 
                pengiriman. Gratis ongkir untuk pembelian minimal <strong>Rp200.000</strong> 
                di wilayah Jabodetabek.
              </p>
            </div>
          </div>
        </div>

        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
              <Shield className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Keamanan Pengiriman</h2>
              <p className="text-sm text-gray-600 leading-relaxed mt-2">
                Setiap paket dikemas dengan <strong>standar keamanan tinggi</strong> menggunakan 
                buble wrap dan lakban segel. Setiap pesanan dilengkapi dengan <strong>asuransi 
                pengiriman</strong> untuk melindungi dari kerusakan atau kehilangan.
              </p>
            </div>
          </div>
        </div>

        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
              <Clock className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Jam Operasional</h2>
              <div className="text-sm text-gray-600 leading-relaxed mt-2 space-y-1">
                <p><strong>Senin–Jumat:</strong> 08.00 – 17.00 WIB</p>
                <p><strong>Sabtu:</strong> 08.00 – 14.00 WIB</p>
                <p><strong>Minggu & Hari Libur:</strong> Libur</p>
                <p className="text-gray-400 text-xs mt-2">
                  Pesanan di luar jam operasional akan diproses di hari kerja berikutnya.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
