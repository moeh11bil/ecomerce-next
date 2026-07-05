"use client"
import { useState, useEffect } from "react"
import { MapPin, Trash2, Edit2, CheckCircle, Plus } from "lucide-react"
import { Button } from "@/components/ui/Button"
import { Tooltip } from "@/components/ui/Tooltip"
import { AddressModal } from "@/components/admin/AddressModal"
import ConfirmModal from "@/components/admin/ConfirmModal"
import { api } from "@/lib/api"
import { getSession } from "@/actions/session"
import { Profile } from "@/lib/types"
import toast from "react-hot-toast"

interface Address {
  id: string; label: string; name: string; phone: string
  street: string; city: string; province: string; postalCode: string; isPrimary: boolean
}

export default function AddressPage() {
  const [token, setToken] = useState<string | null>(null)
  const [addresses, setAddresses] = useState<Address[]>([])
  const [profile, setProfile] = useState<Profile | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingAddress, setEditingAddress] = useState<Address | null>(null)
  const [deletingAddress, setDeletingAddress] = useState<Address | null>(null)

  useEffect(() => {
    getSession().then(session => { if (session) setToken(session.token) })
  }, [])

  useEffect(() => {
    if (token) {
        api.account.addresses.list(token).then(setAddresses).catch(() => {})
        api.account.profile.get(token).then(setProfile).catch(() => {})
    }
  }, [token])

  const setPrimary = async (id: string) => {
    if (!token) return
    try {
        await api.account.addresses.update(id, { isPrimary: true }, token)
        setAddresses(prev => prev.map(a => a.id === id ? { ...a, isPrimary: true } : { ...a, isPrimary: false }))
        toast.success("Alamat utama diperbarui")
    } catch { toast.error("Gagal memperbarui alamat utama") }
  }

  const handleDelete = async () => {
    if (!deletingAddress || !token) return
    try {
        await api.account.addresses.delete(deletingAddress.id, token)
        setAddresses(prev => prev.filter(a => a.id !== deletingAddress.id))
        toast.success("Alamat dihapus")
    } catch { toast.error("Gagal menghapus alamat") }
    finally { setDeletingAddress(null) }
  }

  const openEdit = (addr: Address) => {
    setEditingAddress(addr)
    setShowModal(true)
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm animate-fade-in-up">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">Alamat Pengiriman</h2>
        <Button onClick={() => { setEditingAddress(null); setShowModal(true) }} size="sm">
            <Plus className="w-4 h-4 mr-1" /> Tambah
        </Button>
      </div>
      
      {addresses.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <MapPin className="w-12 h-12 mx-auto mb-3" />
          <p>Belum ada alamat</p>
        </div>
      ) : (
        <div className="space-y-4">
          {addresses.map((addr) => (
            <div key={addr.id} className="p-4 bg-gray-50 rounded-xl border border-gray-200 flex justify-between items-start">
              <div>
                <p className="font-semibold">{addr.label} {addr.isPrimary && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full ml-2">Utama</span>}</p>
                <p className="text-sm text-gray-600 mt-1">{addr.street}, {addr.city}, {addr.province}, {addr.postalCode}</p>
              </div>
              <div className="flex gap-2 items-center">
                    {!addr.isPrimary && (
                      <Tooltip text="Jadikan Utama">
                        <button onClick={() => setPrimary(addr.id)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition">
                          <CheckCircle className="w-4 h-4" />
                        </button>
                      </Tooltip>
                    )}
                    <Tooltip text="Edit">
                      <button onClick={() => openEdit(addr)} className="p-2 text-gray-500 hover:text-blue-600 hover:bg-gray-200 rounded-lg transition">
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </Tooltip>
                    <Tooltip text="Hapus">
                      <button onClick={() => setDeletingAddress(addr)} className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition">
                          <Trash2 className="w-4 h-4" />
                      </button>
                    </Tooltip>
              </div>
            </div>
          ))}
        </div>
      )}
      <AddressModal 
        isOpen={showModal} 
        onClose={() => setShowModal(false)} 
        onAdd={(newAddr: Address) => setAddresses([...addresses, newAddr])} 
        onEdit={(updated: Address) => setAddresses(addresses.map(a => a.id === updated.id ? updated : a))}
        token={token} 
        profile={profile} 
        initialData={editingAddress} 
      />
      <ConfirmModal 
        isOpen={!!deletingAddress} 
        onClose={() => setDeletingAddress(null)} 
        onConfirm={handleDelete} 
        title="Hapus Alamat" 
        message="Apakah Anda yakin ingin menghapus alamat ini?" 
        confirmLabel="Hapus"
        confirmClass="bg-red-600 hover:bg-red-700"
      />
    </div>
  )
}
