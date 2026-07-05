"use client"
import { useState, useEffect } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/Button"
import { getSession } from "@/actions/session"
import { api } from "@/lib/api"
import { Store, Users, Mail, Phone, MapPin, Globe, MessageCircle, Receipt, Truck, Plus, Trash2 } from "lucide-react"
import toast from "react-hot-toast"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api"
const BASE_URL = API_URL.replace("/api", "")

type Section = 'toko' | 'pembayaran' | 'pengguna'

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg className={className || "w-4 h-4"} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
    </svg>
  )
}

export default function SettingsPage() {
  const [section, setSection] = useState<Section>('toko')
  const [heroImage, setHeroImage] = useState<string>("")
  const [storeName, setStoreName] = useState("")
  const [contactEmail, setContactEmail] = useState("support@myshop.id")
  const [contactPhone, setContactPhone] = useState("+62 812 3456 7890")
  const [contactAddress, setContactAddress] = useState("Jakarta, Indonesia")
  const [socialWebsite, setSocialWebsite] = useState("")
  const [socialFacebook, setSocialFacebook] = useState("")
  const [socialWhatsapp, setSocialWhatsapp] = useState("")
  const [taxEnabled, setTaxEnabled] = useState(true)
  const [taxRate, setTaxRate] = useState(11)
  const [shippingFlatRate, setShippingFlatRate] = useState(20000)
  const [shippingFreeMin, setShippingFreeMin] = useState(100000)
  const [bankList, setBankList] = useState<Array<{ name: string; account: string; accountName: string }>>([])
  const [newBankName, setNewBankName] = useState("")
  const [newBankAccount, setNewBankAccount] = useState("")
  const [newBankAccountName, setNewBankAccountName] = useState("")
  const [qrisImage, setQrisImage] = useState("")
  const [loading, setLoading] = useState(false)
  const [token, setToken] = useState("")
  const [users, setUsers] = useState<Array<{ id: string; name: string; email: string; role: string; createdAt: string }>>([])
  const [editingUser, setEditingUser] = useState<string | null>(null)
  const [editPassword, setEditPassword] = useState("")
  const [savingPass, setSavingPass] = useState(false)
  const [savingRole, setSavingRole] = useState<Record<string, boolean>>({})

  useEffect(() => {
    getSession().then(s => s?.token && setToken(s.token))
    api.settings.get().then(s => {
      setStoreName(s.storeName)
      setHeroImage(s.heroImage)
      setContactEmail(s.contactEmail)
      setContactPhone(s.contactPhone)
      setContactAddress(s.contactAddress)
      setSocialWebsite(s.socialWebsite)
      setSocialFacebook(s.socialFacebook)
      setSocialWhatsapp(s.socialWhatsapp)
      setTaxEnabled(s.taxEnabled)
      setTaxRate(s.taxRate)
      setShippingFlatRate(s.shippingFlatRate)
      setShippingFreeMin(s.shippingFreeMin)
      try { setBankList(JSON.parse(s.bankAccounts || "[]")) } catch { setBankList([]) }
      setQrisImage(s.qrisImage)
    }).catch(() => toast.error("Gagal memuat pengaturan"))
  }, [])

  useEffect(() => {
    if (!token) return
    api.admin.users.list(token).then(r => setUsers(r.users)).catch(() => {})
  }, [token])

  const handleSaveStore = async () => {
    setLoading(true)
    try {
      await api.settings.save({ storeName, heroImage, contactEmail, contactPhone, contactAddress, socialWebsite, socialFacebook, socialWhatsapp, taxEnabled, taxRate, shippingFlatRate, shippingFreeMin, bankAccounts: JSON.stringify(bankList), qrisImage }, token)
      toast.success("Pengaturan berhasil disimpan")
    } catch {
      toast.error("Gagal menyimpan pengaturan")
    } finally {
      setLoading(false)
    }
  }

  const handleUploadHero = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !token) return
    const formData = new FormData()
    formData.append("image", file)
    try {
      const res = await fetch(`${API_URL}/upload`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: formData })
      if (!res.ok) throw new Error("Gagal mengunggah")
      const data = await res.json()
      setHeroImage(`${BASE_URL}${data.url}`)
      toast.success("Gambar hero berhasil diunggah")
    } catch {
      toast.error("Gagal unggah gambar")
    }
  }

  const handleUploadQris = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !token) return
    const formData = new FormData()
    formData.append("image", file)
    try {
      const res = await fetch(`${API_URL}/upload`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: formData })
      if (!res.ok) throw new Error("Gagal mengunggah")
      const data = await res.json()
      setQrisImage(`${BASE_URL}${data.url}`)
      toast.success("Gambar QRIS berhasil diunggah")
    } catch {
      toast.error("Gagal unggah gambar QRIS")
    }
  }

  const addBank = () => {
    if (!newBankName || !newBankAccount || !newBankAccountName) { toast.error("Semua field wajib diisi"); return }
    setBankList(prev => [...prev, { name: newBankName, account: newBankAccount, accountName: newBankAccountName }])
    setNewBankName(""); setNewBankAccount(""); setNewBankAccountName("")
    toast.success("Bank ditambahkan")
  }

  const removeBank = (index: number) => {
    setBankList(prev => prev.filter((_, i) => i !== index))
    toast.success("Bank dihapus")
  }

  const handleUpdatePassword = async (userId: string) => {
    if (editPassword.length < 6) {
      toast.error("Password minimal 6 karakter")
      return
    }
    setSavingPass(true)
    try {
      await api.admin.users.updatePassword(userId, editPassword, token)
      toast.success("Password berhasil diperbarui")
      setEditingUser(null)
      setEditPassword("")
    } catch {
      toast.error("Gagal memperbarui password")
    } finally {
      setSavingPass(false)
    }
  }

  const handleUpdateRole = async (userId: string, role: string) => {
    setSavingRole(prev => ({ ...prev, [userId]: true }))
    try {
      await api.admin.users.updateRole(userId, role, token)
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role } : u))
      toast.success("Role berhasil diperbarui")
    } catch {
      toast.error("Gagal memperbarui role")
    } finally {
      setSavingRole(prev => ({ ...prev, [userId]: false }))
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
        <h1 className="text-2xl font-bold text-gray-800">Pengaturan</h1>
        <p className="text-gray-500">Konfigurasi sistem dan manajemen pengguna.</p>
      </div>

      {/* Tab Pilihan */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
        <div className="flex bg-gray-100 rounded-2xl p-1">
          <button
            onClick={() => setSection('toko')}
            className={`flex items-center justify-center gap-2 flex-1 py-3 text-sm font-semibold rounded-xl transition ${
              section === 'toko' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500'
            }`}
          >
            <Store className="w-4 h-4" />
            Informasi Toko
          </button>
          <button
            onClick={() => setSection('pengguna')}
            className={`flex items-center justify-center gap-2 flex-1 py-3 text-sm font-semibold rounded-xl transition ${
              section === 'pengguna' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500'
            }`}
          >
            <Users className="w-4 h-4" />
            Kelola Pengguna
          </button>
          <button
            onClick={() => setSection('pembayaran')}
            className={`flex items-center justify-center gap-2 flex-1 py-3 text-sm font-semibold rounded-xl transition ${
              section === 'pembayaran' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500'
            }`}
          >
            <Receipt className="w-4 h-4" />
            Pembayaran
          </button>
        </div>
      </div>

      {/* Informasi Toko */}
      {section === 'toko' && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700">Nama Toko</label>
            <input type="text" className="w-full mt-1 p-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" value={storeName} onChange={(e) => setStoreName(e.target.value)} />
          </div>
          <div className="pt-4 border-t space-y-4">
            <label className="block text-sm font-medium text-gray-700">Hero Section</label>
            {heroImage && (
              <div className="mt-2 mb-4">
                <Image src={heroImage} alt="Hero Background" width={600} height={192} unoptimized className="w-full h-48 object-cover rounded-xl" />
              </div>
            )}
            <input type="file" accept="image/*" onChange={handleUploadHero} className="w-full p-2 border border-gray-200 rounded-xl" />
          </div>

          <div className="pt-4 border-t space-y-4">
            <h3 className="text-sm font-semibold text-gray-800">Kontak</h3>
            <div>
              <label className="block text-sm font-medium text-gray-700 flex items-center gap-1.5"><Mail className="w-4 h-4" /> Email</label>
              <input type="email" className="w-full mt-1 p-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 flex items-center gap-1.5"><Phone className="w-4 h-4" /> Telepon</label>
              <input type="text" className="w-full mt-1 p-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 flex items-center gap-1.5"><MapPin className="w-4 h-4" /> Alamat</label>
              <input type="text" className="w-full mt-1 p-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" value={contactAddress} onChange={(e) => setContactAddress(e.target.value)} />
            </div>
          </div>

          <div className="pt-4 border-t space-y-4">
            <h3 className="text-sm font-semibold text-gray-800">Sosial Media</h3>
            <div>
              <label className="block text-sm font-medium text-gray-700 flex items-center gap-1.5"><Globe className="w-4 h-4" /> Website</label>
              <input type="url" placeholder="https://example.com" className="w-full mt-1 p-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" value={socialWebsite} onChange={(e) => setSocialWebsite(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 flex items-center gap-1.5">
                <FacebookIcon /> Facebook
              </label>
              <input type="url" placeholder="https://facebook.com/namatoko" className="w-full mt-1 p-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" value={socialFacebook} onChange={(e) => setSocialFacebook(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 flex items-center gap-1.5"><MessageCircle className="w-4 h-4" /> WhatsApp</label>
              <input type="url" placeholder="https://wa.me/6281234567890" className="w-full mt-1 p-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" value={socialWhatsapp} onChange={(e) => setSocialWhatsapp(e.target.value)} />
            </div>
          </div>

          <div className="pt-4 border-t space-y-4">
            <h3 className="text-sm font-semibold text-gray-800">Pajak & Pengiriman</h3>
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5"><Receipt className="w-4 h-4" /> PPN (Pajak)</label>
              <button
                onClick={() => setTaxEnabled(!taxEnabled)}
                className={`relative w-11 h-6 rounded-full transition-colors ${taxEnabled ? "bg-blue-600" : "bg-gray-300"}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${taxEnabled ? "translate-x-5" : ""}`} />
              </button>
            </div>
            {taxEnabled && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Persentase PPN (%)</label>
                <input type="number" min="0" max="100" className="w-full mt-1 p-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))} />
              </div>
            )}
            <div className="pt-3 border-t">
              <label className="block text-sm font-medium text-gray-700 flex items-center gap-1.5"><Truck className="w-4 h-4" /> Ongkos Kirim (Flat Rate)</label>
              <input type="number" min="0" className="w-full mt-1 p-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" value={shippingFlatRate} onChange={(e) => setShippingFlatRate(Number(e.target.value))} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Minimal Belanja Gratis Ongkir (0 = nonaktif)</label>
              <input type="number" min="0" className="w-full mt-1 p-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" value={shippingFreeMin} onChange={(e) => setShippingFreeMin(Number(e.target.value))} />
            </div>
          </div>
          <Button onClick={handleSaveStore} disabled={loading} variant="primary">Simpan Pengaturan Toko</Button>
        </div>
      )}

      {/* Pengaturan Pembayaran */}
      {section === 'pembayaran' && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 space-y-6">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2"><Receipt className="w-5 h-5" /> Rekening Bank</h2>
          <p className="text-sm text-gray-500">Tambahkan rekening bank yang tersedia untuk pembayaran. Bank yang ditambahkan akan ditampilkan di halaman checkout.</p>

          {/* Daftar bank yang sudah ada */}
          {bankList.length > 0 && (
            <div className="space-y-2">
              {bankList.map((bank, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 font-bold text-sm">{bank.name.slice(0, 2).toUpperCase()}</div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-gray-800">{bank.name}</p>
                    <p className="text-xs text-gray-500">{bank.account} a.n. {bank.accountName}</p>
                  </div>
                  <button onClick={() => removeBank(i)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Form tambah bank */}
          <div className="p-4 bg-blue-50 rounded-xl border border-dashed border-blue-300 space-y-3">
            <p className="text-sm font-semibold text-blue-800">Tambah Bank Baru</p>
            <div className="grid grid-cols-3 gap-3">
              <input type="text" value={newBankName} onChange={(e) => setNewBankName(e.target.value)} placeholder="Nama Bank (BCA)" className="p-2 border border-blue-200 rounded-lg text-sm" />
              <input type="text" value={newBankAccount} onChange={(e) => setNewBankAccount(e.target.value)} placeholder="Nomor Rekening" className="p-2 border border-blue-200 rounded-lg text-sm" />
              <input type="text" value={newBankAccountName} onChange={(e) => setNewBankAccountName(e.target.value)} placeholder="Atas Nama" className="p-2 border border-blue-200 rounded-lg text-sm" />
            </div>
            <Button onClick={addBank} variant="outline" size="sm"><Plus className="w-3 h-3 mr-1" /> Tambah</Button>
          </div>

          <div className="pt-4 border-t">
            <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-3"><Receipt className="w-5 h-5" /> QRIS</h2>
            <p className="text-sm text-gray-500 mb-3">Upload gambar QRIS yang bisa di-scan oleh pelanggan.</p>
            {qrisImage && (
              <div className="mb-3">
                <Image src={qrisImage} alt="QRIS" width={192} height={192} unoptimized className="w-48 h-48 object-contain rounded-xl border border-gray-200 bg-white p-2" />
              </div>
            )}
            <input type="file" accept="image/*" onChange={handleUploadQris} className="w-full p-2 border border-gray-200 rounded-xl" />
          </div>

          <Button onClick={handleSaveStore} disabled={loading} variant="primary">Simpan Pengaturan Pembayaran</Button>
        </div>
      )}

      {/* Kelola Pengguna */}
      {section === 'pengguna' && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 space-y-6">
          <p className="text-sm text-gray-500">Atur role dan password pengguna selain pelanggan.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Nama</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Email</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Role</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Password</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.filter(u => u.role !== 'user').map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{u.name}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{u.email}</td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        onChange={(e) => handleUpdateRole(u.id, e.target.value)}
                        disabled={savingRole[u.id]}
                        className="text-xs font-medium rounded-lg px-2 py-1.5 border border-gray-200 outline-none cursor-pointer"
                      >
                        <option value="admin">admin</option>
                        <option value="pedagang">pedagang</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      {editingUser === u.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="password"
                            value={editPassword}
                            onChange={(e) => setEditPassword(e.target.value)}
                            placeholder="Password baru"
                            className="w-40 px-3 py-1.5 text-sm border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <button onClick={() => handleUpdatePassword(u.id)} disabled={savingPass} className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700">Simpan</button>
                          <button onClick={() => { setEditingUser(null); setEditPassword("") }} className="text-xs text-gray-500 hover:text-gray-700">Batal</button>
                        </div>
                      ) : (
                        <button onClick={() => setEditingUser(u.id)} className="text-xs text-blue-600 hover:underline">Ganti Password</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
