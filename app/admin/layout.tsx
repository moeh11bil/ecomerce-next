"use client"
import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { clearSessionAction } from "@/actions/auth"
import ConfirmModal from "@/components/admin/ConfirmModal"
import { getSession } from "@/actions/session"
import { api } from "@/lib/api"
import toast from "react-hot-toast"
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Tag,
  Settings,
  LogOut,
  Menu,
  X,
  Store
} from "lucide-react"

const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard, href: "/admin" },
  { name: "Kategori", icon: Tag, href: "/admin/categories" },
  { name: "Produk", icon: Package, href: "/admin/products" },
  { name: "Pesanan", icon: ShoppingCart, href: "/admin/orders" },
  { name: "Pelanggan", icon: Users, href: "/admin/customers" },
  { name: "Promo & Diskon", icon: Tag, href: "/admin/promo" },
  { name: "Pengaturan", icon: Settings, href: "/admin/settings" },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [showLogoutModal, setShowLogoutModal] = useState(false)
  const [pendingCount, setPendingCount] = useState(0)

  useEffect(() => {
    getSession().then(session => {
      if (!session?.token) return
        api.admin.orders.count(session.token, '', 'selesai,dibatalkan').then(r => setPendingCount(r.count)).catch(() => {})
    })
    const interval = setInterval(() => {
      getSession().then(session => {
        if (!session?.token) return
      api.admin.orders.count(session.token, '', 'selesai,dibatalkan').then(r => setPendingCount(r.count)).catch(() => {})
      })
    }, 30000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const handleResize = () => {
      setSidebarOpen(window.innerWidth >= 1024)
    }
    handleResize()
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  const handleLogout = async () => {
    await clearSessionAction()
    toast.success("Berhasil keluar")
    router.push('/')
  }

  const currentPage = menuItems.find(i => pathname === i.href)?.name || "Dashboard"

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile floating button */}
      <button
        onClick={() => setSidebarOpen(true)}
        className="lg:hidden fixed top-1/2 -translate-y-1/2 left-0 z-50 w-8 h-16 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-r-xl shadow-xl flex items-center justify-center hover:w-10 transition-all cursor-pointer"
        style={{ display: sidebarOpen ? 'none' : '' }}
      >
        <Menu className="w-5 h-5 text-white" />
      </button>

      <div className="flex h-screen overflow-hidden">
        {/* Sidebar */}
        <aside
          className={`
            z-30 shrink-0 bg-white border border-gray-200 shadow-lg
            rounded-2xl my-6 mx-2
            lg:transition-all lg:duration-300 lg:ease-in-out
            max-lg:fixed max-lg:top-0 max-lg:left-0 max-lg:h-full max-lg:border-r max-lg:rounded-none max-lg:my-0 max-lg:mx-0
            max-lg:transition-transform max-lg:duration-300 max-lg:ease-in-out
            ${sidebarOpen ? "w-72" : "w-20"}
            ${sidebarOpen ? "max-lg:translate-x-0" : "max-lg:-translate-x-full"}
            ${sidebarOpen ? "lg:relative lg:h-[calc(100vh-3rem)]" : "lg:flex lg:flex-col lg:h-[calc(100vh-3rem)]"}
            ${!sidebarOpen && "lg:block"}
          `}
        >
          <div className="flex flex-col h-full">
            {/* Logo */}
            <div className="flex items-center justify-between px-6 py-6 border-b border-gray-200">
              <div className={`flex items-center gap-3 overflow-hidden transition-all ${!sidebarOpen && "lg:justify-center lg:px-0"}`}>
                <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                  <Store className="w-5 h-5 text-white" />
                </div>
                <h1 className={`font-bold text-xl text-gray-800 whitespace-nowrap ${!sidebarOpen && "lg:hidden"}`}>
                  MyShop
                </h1>
                <span className="lg:hidden text-sm font-semibold text-gray-600">{currentPage}</span>
              </div>
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 rounded-xl hover:bg-gray-100 transition lg:flex hidden"
              >
                <Menu className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Close button for mobile */}
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden absolute top-4 right-4 p-1 hover:bg-gray-100 rounded-lg"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>

            {/* Navigation & Footer Container */}
            <div className="flex-1 flex flex-col overflow-hidden">
              <nav className="flex-1 px-4 py-2 space-y-1 overflow-y-auto">
                {menuItems.map((item) => {
                  const isActive = pathname === item.href
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={`
                        flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group
                        ${isActive
                          ? "bg-blue-50 text-blue-600"
                          : "text-gray-600 hover:bg-gray-50"
                        }
                        ${!sidebarOpen && "lg:justify-center lg:px-2"}
                      `}
                    >
                      <div className={`
                        p-2 rounded-xl transition-all
                        ${isActive
                          ? "bg-blue-600 text-white shadow-md"
                          : "bg-gray-100 text-gray-500 group-hover:bg-gray-200"
                        }
                      `}>
                        <item.icon className="w-4 h-4" />
                      </div>
                      <span className={`font-medium text-sm transition-all ${!sidebarOpen && "lg:hidden"}`}>
                        {item.name}
                      </span>
                      {item.name === "Pesanan" && pendingCount > 0 && (
                        <span className={`ml-auto ${!sidebarOpen && "lg:hidden"}`}>
                          <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                            {pendingCount}
                          </span>
                        </span>
                      )}
                    </Link>
                  )
                })}
              </nav>

              {/* Profile & Footer */}
              <div className="p-4 border-t border-gray-200 mt-auto">
                <div className={`
                  flex items-center gap-3 p-3 rounded-xl bg-gray-900 text-white mb-4
                  ${!sidebarOpen && "lg:hidden"}
                `}>
                  <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center font-bold">
                    A
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-sm font-semibold truncate">Admin</p>
                    <p className="text-xs text-gray-400 truncate">admin@myshop.id</p>
                  </div>
                </div>

                <button
                  onClick={() => setShowLogoutModal(true)}
                  className={`
                    flex items-center gap-3 px-4 py-3 rounded-xl transition-all w-full
                    text-red-600 hover:bg-red-50
                    ${!sidebarOpen && "lg:justify-center lg:px-2"}
                  `}
                >
                  <div className="p-2 rounded-xl bg-red-100">
                    <LogOut className="w-4 h-4" />
                  </div>
                  <span className={`text-sm font-medium ${!sidebarOpen && "lg:hidden"}`}>
                    Keluar
                  </span>
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile Overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-20 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <main className="flex-1 flex flex-col max-lg:h-[calc(100dvh-3.5rem)] lg:h-[calc(100vh-3rem)] mr-6 overflow-y-auto px-6">
          <div className="py-6">
            {children}
          </div>
        </main>
      </div>
      <ConfirmModal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={handleLogout}
        title="Konfirmasi Keluar"
        message="Apakah Anda yakin ingin keluar?"
        confirmLabel="Keluar"
        confirmClass="bg-red-600 hover:bg-red-700"
      />
    </div>
  )
}
