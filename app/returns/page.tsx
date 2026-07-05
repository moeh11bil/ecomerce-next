"use client"
import { useState, useEffect } from "react"
import { api } from "@/lib/api"
import { ArrowLeft, RotateCcw, Shield, Clock, CreditCard, HelpCircle } from "lucide-react"
import Link from "next/link"

export default function ReturnsPage() {
  const [storeName, setStoreName] = useState("MyShop")
  const [contactEmail, setContactEmail] = useState("support@myshop.id")
  const [contactPhone, setContactPhone] = useState("+62 812 3456 7890")

  useEffect(() => {
    api.settings.get().then(s => {
      setStoreName(s.storeName)
      setContactEmail(s.contactEmail)
      setContactPhone(s.contactPhone)
    })
  }, [])

  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-blue-600 mb-6">
        <ArrowLeft className="w-4 h-4" /> Kembali
      </Link>

      <h1 className="text-3xl font-bold mb-2">Kebijakan Retur</h1>
      <p className="text-sm text-gray-500 mb-8">{storeName} — Syarat & Ketentuan Pengembalian Barang</p>

      <div className="space-y-6">
        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Batas Waktu Retur</h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                Pengembalian barang dapat dilakukan dalam waktu maksimal <strong>7 hari</strong> sejak barang diterima. 
                Pengajuan setelah batas waktu tersebut tidak dapat diproses.
              </p>
            </div>
          </div>
        </div>

        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
              <Shield className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Syarat Pengembalian</h2>
              <ul className="text-sm text-gray-600 leading-relaxed space-y-1.5 list-disc pl-5 mt-2">
                <li>Barang dalam kondisi <strong>belum dipakai</strong> dan tidak rusak</li>
                <li>Kelengkapan produk (kotak, aksesoris, kartu garansi) harus disertakan</li>
                <li>Label/segel produk masih utuh dan belum dibuka</li>
                <li>Menyertakan bukti pembelian (nomor pesanan)</li>
                <li>Barang yang sudah di-<em>custom</em> tidak dapat diretur</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
              <RotateCcw className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Alasan Retur yang Diterima</h2>
              <ul className="text-sm text-gray-600 leading-relaxed space-y-1.5 list-disc pl-5 mt-2">
                <li>Barang <strong>cacat produksi</strong> atau rusak saat pengiriman</li>
                <li>Barang <strong>tidak sesuai</strong> dengan pesanan (ukuran, warna, model)</li>
                <li>Produk <strong>berbeda</strong> dari deskripsi atau foto di toko</li>
                <li>Barang <strong>kedaluwarsa</strong> (untuk produk dengan masa berlaku)</li>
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
              <h2 className="font-semibold mb-1">Proses Pengembalian Dana</h2>
              <p className="text-sm text-gray-600 leading-relaxed mt-2">
                Dana akan dikembalikan maksimal <strong>1×24 jam</strong> setelah barang diterima dan 
                diperiksa oleh tim {storeName}. Pengembalian dana dilakukan melalui metode pembayaran 
                yang sama saat pemesanan.
              </p>
            </div>
          </div>
        </div>

        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
              <HelpCircle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Cara Mengajukan Retur</h2>
              <ol className="text-sm text-gray-600 leading-relaxed space-y-2 list-decimal pl-5 mt-2">
                <li>Hubungi tim support melalui email <strong>{contactEmail}</strong> atau WhatsApp <strong>{contactPhone}</strong></li>
                <li>Sertakan nomor pesanan dan foto barang yang akan diretur</li>
                <li>Tim kami akan memberikan instruksi pengiriman barang retur</li>
                <li>Barang dikirimkan ke alamat yang telah ditentukan</li>
                <li>Dana akan dikembalikan setelah barang diperiksa</li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
