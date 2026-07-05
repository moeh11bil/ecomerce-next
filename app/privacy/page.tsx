"use client"
import { useState, useEffect } from "react"
import { api } from "@/lib/api"
import { ArrowLeft, Shield, Lock, Eye, Database, Mail, Cookie } from "lucide-react"
import Link from "next/link"

export default function PrivacyPage() {
  const [storeName, setStoreName] = useState("MyShop")

  useEffect(() => {
    api.settings.get().then(s => setStoreName(s.storeName))
  }, [])

  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-blue-600 mb-6">
        <ArrowLeft className="w-4 h-4" /> Kembali
      </Link>

      <h1 className="text-3xl font-bold mb-2">Kebijakan Privasi</h1>
      <p className="text-sm text-gray-500 mb-8">{storeName} — Perlindungan Data Pribadi</p>

      <div className="space-y-6">
        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
              <Shield className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Pengumpulan Data</h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                Kami mengumpulkan data pribadi yang Anda berikan saat mendaftar, melakukan 
                pemesanan, atau menghubungi kami. Data tersebut meliputi nama, alamat email, 
                nomor telepon, dan alamat pengiriman.
              </p>
            </div>
          </div>
        </div>

        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
              <Lock className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Keamanan Data</h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                Data pribadi Anda dilindungi dengan <strong>enkripsi SSL</strong> dan disimpan 
                di server yang aman. Kami menerapkan langkah-langkah keamanan teknis untuk 
                mencegah akses tidak sah, perubahan, atau pengungkapan data.
              </p>
            </div>
          </div>
        </div>

        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
              <Eye className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Penggunaan Data</h2>
              <p className="text-sm text-gray-600 leading-relaxed mt-2">
                Data Anda digunakan untuk:
              </p>
              <ul className="text-sm text-gray-600 leading-relaxed space-y-1 list-disc pl-5 mt-2">
                <li>Memproses dan mengirimkan pesanan</li>
                <li>Memberikan informasi status pesanan</li>
                <li>Mengirimkan promo dan penawaran (dengan izin Anda)</li>
                <li>Meningkatkan layanan dan pengalaman berbelanja</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
              <Database className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Penyimpanan Data</h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                Data pribadi Anda akan disimpan selama akun Anda masih aktif. Jika akun 
                dihapus, data akan dihapus dalam waktu maksimal <strong>30 hari</strong> 
                kecuali data yang wajib disimpan sesuai ketentuan hukum.
              </p>
            </div>
          </div>
        </div>

        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
              <Mail className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Hak Anda</h2>
              <p className="text-sm text-gray-600 leading-relaxed mt-2">
                Anda memiliki hak untuk:
              </p>
              <ul className="text-sm text-gray-600 leading-relaxed space-y-1 list-disc pl-5 mt-2">
                <li>Mengakses dan memperbarui data pribadi Anda</li>
                <li>Meminta penghapusan data akun</li>
                <li>Menolak penerimaan email promosi</li>
                <li>Menarik izin penggunaan data kapan saja</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
              <Cookie className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="font-semibold mb-1">Cookie</h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                Website ini menggunakan cookie untuk meningkatkan pengalaman berbelanja Anda. 
                Dengan menggunakan website ini, Anda menyetujui penggunaan cookie sesuai 
                dengan kebijakan ini.
              </p>
            </div>
          </div>
        </div>
      </div>

      <p className="text-xs text-gray-400 mt-8">
        Kebijakan privasi ini terakhir diperbarui pada 1 Januari 2026. 
        {storeName} berhak mengubah kebijakan ini sewaktu-waktu dengan pemberitahuan melalui website.
      </p>
    </div>
  )
}
