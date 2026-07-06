"use client"
import { useState, useEffect, useRef } from "react"
import { createPortal } from "react-dom"
import { X } from "lucide-react"
import { Button } from "@/components/ui/Button"
import { api } from "@/lib/api"
import toast from "react-hot-toast"
import { Profile } from "@/lib/types"

interface EditProfileModalProps {
  isOpen: boolean
  onClose: () => void
  profile: Profile | null
  token: string | null
  onUpdate: (updated: Profile) => void
}

export const EditProfileModal = ({ isOpen, onClose, profile, token, onUpdate }: EditProfileModalProps) => {
  const [data, setData] = useState({ name: profile?.name || "", phone: profile?.phone || "" })
  const [loading, setLoading] = useState(false)
  const [mounted, setMounted] = useState(false)
  const prevProfile = useRef(profile)

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), [])

  useEffect(() => {
    if (profile && profile !== prevProfile.current) {
      prevProfile.current = profile
      setData({ name: profile.name, phone: profile.phone ?? "" })
    }
  }, [profile])

  if (!isOpen || !mounted) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return
    setLoading(true)
    try {
      const updated = await api.account.profile.update(data, token)
      onUpdate({ ...profile!, ...updated } as Profile)
      onClose()
      toast.success("Profil berhasil diubah")
    } catch { toast.error("Gagal mengubah profil") }
    finally { setLoading(false) }
  }

  const content = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 w-screen h-screen">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        <h3 className="text-lg font-bold mb-4">Edit Profil</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Nama Lengkap</label>
            <input className="w-full p-2 border rounded-lg text-sm" value={data.name} onChange={e => setData({...data, name: e.target.value})} required />
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">No. Telepon</label>
            <input className="w-full p-2 border rounded-lg text-sm" value={data.phone} onChange={e => setData({...data, phone: e.target.value})} required />
          </div>
          <Button type="submit" className="w-full mt-2" isLoading={loading}>Simpan Perubahan</Button>
        </form>
      </div>
    </div>
  )

  return createPortal(content, document.body)
}
