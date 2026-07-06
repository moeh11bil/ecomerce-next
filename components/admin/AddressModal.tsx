"use client"
import { useState, useEffect, useRef } from "react"
import { createPortal } from "react-dom"
import { X } from "lucide-react"
import { Button } from "@/components/ui/Button"
import { api } from "@/lib/api"
import toast from "react-hot-toast"
import { Address, Profile } from "@/lib/types"

interface AddressModalProps {
  isOpen: boolean
  onClose: () => void
  onAdd: (addr: Address) => void
  onEdit: (addr: Address) => void
  token: string | null
  profile: Profile | null
  initialData: Address | null
}

export const AddressModal = ({ isOpen, onClose, onAdd, onEdit, token, profile, initialData }: AddressModalProps) => {
  const isEdit = !!initialData
  const [data, setData] = useState({ 
    label: initialData?.label || "Rumah", 
    name: profile?.name || "", 
    phone: profile?.phone || "", 
    street: initialData?.street || "", 
    city: initialData?.city || "", 
    province: initialData?.province || "", 
    postalCode: initialData?.postalCode || "" 
  })
  const [loading, setLoading] = useState(false)
  const [mounted, setMounted] = useState(false)
  const prevInitialData = useRef(initialData)
  const prevProfile = useRef(profile)

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), [])

  useEffect(() => {
    if (initialData && (initialData !== prevInitialData.current || profile !== prevProfile.current)) {
        prevInitialData.current = initialData
        prevProfile.current = profile
        setData({
            label: initialData.label,
            name: profile?.name || "",
            phone: profile?.phone || "",
            street: initialData.street,
            city: initialData.city,
            province: initialData.province,
            postalCode: initialData.postalCode
        })
    }
  }, [initialData, profile])

  if (!isOpen || !mounted) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return
    setLoading(true)
    try {
      if (isEdit && initialData) {
        const updated = await api.account.addresses.update(initialData.id, data, token)
        onEdit(updated)
        toast.success("Alamat berhasil diubah")
      } else {
        const newAddr = await api.account.addresses.create(data, token)
        onAdd(newAddr)
        toast.success("Alamat berhasil ditambah")
      }
      onClose()
    } catch { toast.error("Gagal menyimpan alamat") }
    finally { setLoading(false) }
  }

  const content = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 w-screen h-screen">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        <h3 className="text-lg font-bold mb-4">{isEdit ? "Edit Alamat" : "Tambah Alamat"}</h3>
        <form onSubmit={handleSubmit} className="space-y-3">
          <select className="w-full p-2 border rounded-lg text-sm" value={data.label} onChange={e => setData({...data, label: e.target.value})}>
            <option value="Rumah">Rumah</option>
            <option value="Kantor">Kantor</option>
            <option value="Apartemen">Apartemen</option>
          </select>
          <input className="w-full p-2 border rounded-lg text-sm bg-gray-100 text-gray-500 cursor-not-allowed" placeholder="Nama Penerima" value={data.name} readOnly disabled />
          <input className="w-full p-2 border rounded-lg text-sm bg-gray-100 text-gray-500 cursor-not-allowed" placeholder="No. Telepon" value={data.phone} readOnly disabled />
          <input className="w-full p-2 border rounded-lg text-sm" placeholder="Alamat Jalan" value={data.street} onChange={e => setData({...data, street: e.target.value})} required />
          <div className="grid grid-cols-2 gap-2">
            <input className="w-full p-2 border rounded-lg text-sm" placeholder="Kota" value={data.city} onChange={e => setData({...data, city: e.target.value})} required />
            <input className="w-full p-2 border rounded-lg text-sm" placeholder="Provinsi" value={data.province} onChange={e => setData({...data, province: e.target.value})} required />
          </div>
          <input className="w-full p-2 border rounded-lg text-sm" placeholder="Kode Pos" value={data.postalCode} onChange={e => setData({...data, postalCode: e.target.value})} required />
          <Button type="submit" className="w-full mt-2" isLoading={loading}>{isEdit ? "Update Alamat" : "Simpan Alamat"}</Button>
        </form>
      </div>
    </div>
  )

  return createPortal(content, document.body)
}
