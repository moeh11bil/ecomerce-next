"use client"
import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { X } from "lucide-react"
import { Button } from "@/components/ui/Button"
import { api } from "@/lib/api"
import toast from "react-hot-toast"

interface ChangePasswordModalProps {
  isOpen: boolean
  onClose: () => void
  token: string | null
}

export const ChangePasswordModal = ({ isOpen, onClose, token }: ChangePasswordModalProps) => {
  const [data, setData] = useState({ currentPassword: "", newPassword: "" })
  const [loading, setLoading] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), []) // eslint-disable-line react-hooks/set-state-in-effect

  if (!isOpen || !mounted) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return
    setLoading(true)
    try {
      await api.account.password(data, token)
      toast.success("Password berhasil diubah")
      onClose()
      setData({ currentPassword: "", newPassword: "" })
    } catch (e: Error | unknown) {
      toast.error((e instanceof Error ? e.message : null) || "Gagal mengubah password")
    } finally {
      setLoading(false)
    }
  }

  const content = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 w-screen h-screen">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        <h3 className="text-lg font-bold mb-4">Ganti Password</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Password Saat Ini</label>
            <input type="password" className="w-full p-2 border rounded-lg text-sm" value={data.currentPassword} onChange={e => setData({...data, currentPassword: e.target.value})} required />
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-1 block">Password Baru</label>
            <input type="password" className="w-full p-2 border rounded-lg text-sm" value={data.newPassword} onChange={e => setData({...data, newPassword: e.target.value})} required />
          </div>
          <Button type="submit" className="w-full mt-2" isLoading={loading}>Simpan Perubahan</Button>
        </form>
      </div>
    </div>
  )

  return createPortal(content, document.body)
}
