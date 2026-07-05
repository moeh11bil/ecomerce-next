"use client"
import { useState, useEffect } from "react"
import { Edit2, Clock, Package, Heart } from "lucide-react"
import { Button } from "@/components/ui/Button"
import { EditProfileModal } from "@/components/admin/EditProfileModal"
import { api } from "@/lib/api"
import { getSession } from "@/actions/session"
import { formatCurrency } from "@/lib/utils"

interface Profile {
  id: string; email: string; name: string; phone: string | null
  role: string; createdAt: string
  totalOrders: number; completedOrders: number; totalSpending: number; wishlistCount: number
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    getSession().then(session => { if (session) setToken(session.token) })
  }, [])

  useEffect(() => {
    if (token) api.account.profile.get(token).then(setProfile).catch(() => {})
  }, [token])

  return (
    <div className="animate-fade-in-up">
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
        <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold">Informasi Profil</h2>
            <Button size="sm" variant="outline" onClick={() => setShowModal(true)}>
                <Edit2 className="w-4 h-4 mr-1" /> Edit
            </Button>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label className="text-sm text-gray-500 block">Nama Lengkap</label>
            <p className="font-medium mt-1">{profile?.name || "-"}</p>
          </div>
          <div>
            <label className="text-sm text-gray-500 block">Email</label>
            <p className="font-medium mt-1">{profile?.email || "-"}</p>
          </div>
          <div>
            <label className="text-sm text-gray-500 block">No. Telepon</label>
            <p className="font-medium mt-1">{profile?.phone || "-"}</p>
          </div>
          <div>
            <label className="text-sm text-gray-500 block">Member Sejak</label>
            <p className="font-medium mt-1">{profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString("id-ID", { year: "numeric", month: "long", day: "numeric" }) : "-"}</p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-2 md:gap-4">
        <div className="bg-white rounded-xl border border-gray-100 p-3 md:p-4 flex flex-col md:flex-row items-center gap-1 md:gap-3 text-center md:text-left">
          <div className="w-8 h-8 md:w-10 md:h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
            <Clock className="w-4 h-4 md:w-5 md:h-5 text-green-600" />
          </div>
          <div>
            <p className="text-[10px] md:text-xs text-gray-500">Total Belanja</p>
            <p className="font-bold text-xs md:text-lg truncate">{formatCurrency(profile?.totalSpending || 0)}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-3 md:p-4 flex flex-col md:flex-row items-center gap-1 md:gap-3 text-center md:text-left">
          <div className="w-8 h-8 md:w-10 md:h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
            <Package className="w-4 h-4 md:w-5 md:h-5 text-blue-600" />
          </div>
          <div>
            <p className="text-[10px] md:text-xs text-gray-500">Pesanan Selesai</p>
            <p className="font-bold text-xs md:text-lg">{profile?.completedOrders || 0}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 p-3 md:p-4 flex flex-col md:flex-row items-center gap-1 md:gap-3 text-center md:text-left">
          <div className="w-8 h-8 md:w-10 md:h-10 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
            <Heart className="w-4 h-4 md:w-5 md:h-5 text-purple-600" />
          </div>
          <div>
            <p className="text-[10px] md:text-xs text-gray-500">Wishlist</p>
            <p className="font-bold text-xs md:text-lg">{profile?.wishlistCount || 0}</p>
          </div>
        </div>
      </div>
      
      <EditProfileModal 
        isOpen={showModal} 
        onClose={() => setShowModal(false)} 
        profile={profile} 
        token={token} 
        onUpdate={(updated: Profile) => setProfile({ ...profile, ...updated } as Profile)} 
      />
    </div>
  )
}
