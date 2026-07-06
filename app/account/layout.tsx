"use client"
import { useState, useEffect } from "react"
import { User, Package, Heart, Settings, LogOut, MapPin, Bell, Star } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { getSession } from "@/actions/session"
import { clearSessionAction } from "@/actions/auth"
import { api } from "@/lib/api"
import { onWsEvent } from "@/lib/websocket"
import toast from "react-hot-toast"
import ConfirmModal from "@/components/admin/ConfirmModal"

interface Profile {
  id: string; email: string; name: string; phone: string | null
  role: string; createdAt: string
  totalOrders: number; completedOrders: number; totalSpending: number; wishlistCount: number
}

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [token, setToken] = useState<string | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [activeOrdersCount, setActiveOrdersCount] = useState(0)
  const [wishlistCount, setWishlistCount] = useState(0)
  const [notifCount, setNotifCount] = useState(0)
  const [showLogoutModal, setShowLogoutModal] = useState(false)

  useEffect(() => {
    getSession().then(session => {
      if (!session) { router.push("/login"); return }
      setToken(session.token)
    })
  }, [router])

  useEffect(() => {
    const refreshCounts = () => {
        if (!token) return
        api.account.wishlist.list(token).then(w => setWishlistCount(Array.isArray(w) ? w.length : 0)).catch(() => {})
        api.account.notifications.unreadCount(token).then(data => setNotifCount(data.count)).catch(() => {})
        api.orders.list(token).then(data => {
            const orders = data.orders
            const active = Array.isArray(orders) ? orders.filter(o => o.status !== "selesai" && o.status !== "dibatalkan").length : 0
            setActiveOrdersCount(active)
        }).catch(() => {})
    }

    if (token) {
        refreshCounts()
        window.addEventListener('wishlistChanged', refreshCounts)
        window.addEventListener('notificationsChanged', refreshCounts)
        window.addEventListener('ordersChanged', refreshCounts)
        return () => { window.removeEventListener('wishlistChanged', refreshCounts); window.removeEventListener('notificationsChanged', refreshCounts); window.removeEventListener('ordersChanged', refreshCounts) }
    }
  }, [token])

  useEffect(() => {
    const unsubNotification = onWsEvent("notification", () => {
      setNotifCount(prev => prev + 1)
    })
    const unsubOrderStatus = onWsEvent("order_status", () => {
      if (!token) return
      api.orders.list(token).then(data => {
        const orders = data.orders
        const active = Array.isArray(orders) ? orders.filter(o => o.status !== "selesai" && o.status !== "dibatalkan").length : 0
        setActiveOrdersCount(active)
      }).catch(() => {})
    })
    return () => { unsubNotification(); unsubOrderStatus() }
  }, [token])

  useEffect(() => {
    if (!token) return
    api.account.profile.get(token).then(setProfile).catch(() => {})
    api.orders.list(token).then(data => {
        const orders = data.orders
        const active = Array.isArray(orders) ? orders.filter(o => o.status !== "selesai" && o.status !== "dibatalkan").length : 0
        setActiveOrdersCount(active)
    }).catch(() => {})
  }, [token])

  const getInitials = (name: string) => name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)

  const menuItems = [
    { id: "profile", label: "Profil Saya", icon: User, path: "/account" },
    { id: "orders", label: "Pesanan Saya", icon: Package, path: "/account/orders", badge: activeOrdersCount > 0 ? String(activeOrdersCount) : undefined },
    { id: "wishlist", label: "Wishlist", icon: Heart, path: "/account/wishlist", badge: wishlistCount > 0 ? String(wishlistCount) : undefined },
    { id: "address", label: "Alamat Saya", icon: MapPin, path: "/account/address" },
    { id: "notifications", label: "Notifikasi", icon: Bell, path: "/account/notifications", badge: notifCount > 0 ? String(notifCount) : undefined },
    { id: "settings", label: "Pengaturan", icon: Settings, path: "/account/settings" },
  ]

  return (
    <section className="py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
            Akun Saya
          </h1>
          <p className="text-gray-500 mt-2">Kelola akun dan lihat aktivitas belanjamu</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8 items-stretch">
          <div className="lg:w-80 flex-shrink-0 flex flex-col">
            <div className="bg-white rounded-2xl border border-gray-100 p-6 text-center mb-6 shadow-sm">
              <div className="relative w-24 h-24 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                <span className="text-3xl font-bold text-white">{profile ? getInitials(profile.name) : "??"}</span>
                <div className="absolute -bottom-1 -right-1 bg-white p-1 rounded-full shadow-md">
                    <div className="bg-gradient-to-r from-yellow-400 to-amber-500 rounded-full w-5 h-5 flex items-center justify-center">
                        <Star className="w-3 h-3 text-white fill-white" />
                    </div>
                </div>
              </div>
              <h3 className="font-semibold text-lg">{profile?.name || "Pengguna"}</h3>
              <p className="text-sm text-gray-500 mt-1">{profile?.email || ""}</p>
              <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 border border-amber-100 rounded-full">
                <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">Member</span>
              </div>
            </div>

            <nav className="bg-white rounded-2xl border border-gray-100 shadow-sm flex lg:flex-col overflow-x-auto lg:overflow-visible no-scrollbar flex-1">
              {menuItems.map((item) => (
                <Link
                  key={item.id}
                  href={item.path}
                  className={`flex-shrink-0 flex items-center justify-center lg:justify-between px-5 py-3.5 transition-colors ${
                    pathname === item.path
                      ? "bg-blue-50 text-blue-600 lg:border-r-4 border-b-2 lg:border-b-0 border-blue-600"
                      : "hover:bg-gray-50 text-gray-700"
                  }`}
                >
                  <div className="flex items-center gap-2 relative">
                    <item.icon className="w-5 h-5 lg:w-4 lg:h-4" />
                    
                    {/* Badge mobile: absolute on icon */}
                    {item.badge && (
                      <span className="lg:hidden absolute -top-2 -right-2 bg-red-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full">
                        {item.badge}
                      </span>
                    )}
                    
                    <span className="text-sm font-medium whitespace-nowrap hidden lg:block">{item.label}</span>
                  </div>

                  {/* Badge desktop: positioned to the right */}
                  {item.badge && (
                    <span className="hidden lg:block bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                      {item.badge}
                    </span>
                  )}
                </Link>
              ))}
              <div className="border-l lg:border-l-0 lg:border-t border-gray-100 flex-shrink-0 mt-auto">
                <button onClick={() => setShowLogoutModal(true)} className="w-full flex items-center gap-2 px-5 py-3.5 text-red-600 hover:bg-red-50 transition-colors">
                  <LogOut className="w-5 h-5 lg:w-4 lg:h-4" />
                  <span className="text-sm font-medium whitespace-nowrap hidden lg:block">Keluar</span>
                </button>
              </div>
            </nav>
          </div>

          <div className="flex-1 h-full">{children}</div>
        </div>
      </div>
      <ConfirmModal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={async () => { await clearSessionAction(); toast.success("Berhasil keluar"); router.push('/') }}
        title="Konfirmasi Keluar"
        message="Apakah Anda yakin ingin keluar?"
        confirmLabel="Keluar"
        confirmClass="bg-red-600 hover:bg-red-700"
      />
    </section>
  )
}
