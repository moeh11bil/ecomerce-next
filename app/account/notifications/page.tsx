"use client"
import { useState, useEffect } from "react"
import { Bell } from "lucide-react"
import { Button } from "@/components/ui/Button"
import { api } from "@/lib/api"
import { getSession } from "@/actions/session"
import { NotificationSettings, Notification } from "@/lib/types"
import { onWsEvent } from "@/lib/websocket"
import Link from "next/link"
import toast from "react-hot-toast"

export default function NotificationsPage() {
  const [token, setToken] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState("history")
  const [settings, setSettings] = useState<NotificationSettings | null>(null)
  const [history, setHistory] = useState<Notification[]>([])
  const [page, setPage] = useState(1)
  const itemsPerPage = 5

  useEffect(() => {
    getSession().then(session => { if (session) setToken(session.token) })
  }, [])

  useEffect(() => {
    if (!token) return
    let cancelled = false
    const load = async () => {
      api.account.notifications.get(token).then(s => { if (!cancelled) setSettings(s) }).catch(() => {})
      api.account.notifications.history(token).then(data => { if (!cancelled) { setHistory(data); setPage(1) } }).catch(() => {})
    }
    load()
    return () => { cancelled = true }
  }, [token])

  useEffect(() => {
    const unsub = onWsEvent("notification", (data) => {
      const newNotif = {
        id: data.id as string,
        type: data.notificationType as string,
        title: data.title as string,
        message: data.message as string,
        relatedId: data.relatedId as string | null,
        isRead: data.isRead as boolean,
        createdAt: data.createdAt as string,
      }
      setHistory(prev => [newNotif, ...prev])
      toast.success(data.title as string, { duration: 3000 })
    })
    return unsub
  }, [])

  const totalPages = Math.ceil(history.length / itemsPerPage)
  const paginatedHistory = history.slice((page - 1) * itemsPerPage, page * itemsPerPage)

  const markAsRead = async (id: string) => {
    if (!token) return
    try {
      await api.account.notifications.markRead(id, token)
      setHistory(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n))
      window.dispatchEvent(new Event("notificationsChanged"))
      toast.success("Notifikasi ditandai dibaca")
    } catch {
      toast.error("Gagal menandai notifikasi")
    }
  }

  const notifLink = (n: Notification): string => {
    if (n.type === "payment_proof") return "/admin/orders"
    if (n.type === "order_status") return "/account/orders"
    if (n.type === "account") return "/account/settings"
    return "/"
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm animate-fade-in-up">
      <h2 className="text-xl font-bold mb-6">Notifikasi</h2>
      
      <div className="flex gap-4 mb-6 border-b border-gray-100">
        <button onClick={() => setActiveTab("history")} className={`pb-2 text-sm font-medium ${activeTab === "history" ? "text-blue-600 border-b-2 border-blue-600" : "text-gray-500"}`}>Riwayat</button>
        <button onClick={() => setActiveTab("settings")} className={`pb-2 text-sm font-medium ${activeTab === "settings" ? "text-blue-600 border-b-2 border-blue-600" : "text-gray-500"}`}>Pengaturan</button>
      </div>

      {activeTab === "history" ? (
        <>
        <div className="space-y-4">
            {history.length === 0 ? <p className="text-gray-400 text-sm py-4">Belum ada riwayat aktivitas</p> : 
            paginatedHistory.map((n) => (
                <Link key={n.id} href={notifLink(n)}
                    className={`p-4 rounded-xl flex gap-3 transition cursor-pointer hover:shadow-sm ${
                        n.isRead ? "bg-gray-50" : "bg-blue-50/50 border border-blue-100"
                    }`}
                >
                    <Bell className={`w-5 h-5 ${n.isRead ? "text-gray-400" : "text-blue-600"} shrink-0 mt-0.5`} />
                    <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-900">{n.title}</p>
                        <p className="text-xs text-gray-600">{n.message}</p>
                        <p className="text-[10px] text-gray-400 mt-1">{new Date(n.createdAt).toLocaleDateString()}</p>
                    </div>
                    {!n.isRead && (
                        <Button onClick={(e) => { e.preventDefault(); markAsRead(n.id) }} variant="ghost" size="sm" className="text-[10px] font-bold text-blue-600 hover:text-blue-700 shrink-0 px-1">
                            Tandai dibaca
                        </Button>
                    )}
                </Link>
            ))}
        </div>
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-4 mt-6">
            <Button disabled={page === 1} onClick={() => setPage(page - 1)} variant="secondary" size="sm">Prev</Button>
            <span className="text-sm">Page {page} of {totalPages}</span>
            <Button disabled={page >= totalPages} onClick={() => setPage(page + 1)} variant="secondary" size="sm">Next</Button>
          </div>
        )}
        </>
      ) : (
        <div className="space-y-4">
            {settings && Object.entries(settings).filter(([k]) => k !== "id" && k !== "userId").map(([key, val]) => (
            <div key={key} className="flex justify-between items-center p-4 border rounded-xl">
                <span className="font-medium text-sm capitalize">{key}</span>
                <input
                type="checkbox"
                checked={val as boolean}
                onChange={async (e) => {
                    const updated = await api.account.notifications.update({ [key]: e.target.checked }, token!)
                    setSettings(updated)
                }}
                className="w-5 h-5 accent-blue-600"
                />
            </div>
            ))}
        </div>
      )}
    </div>
  )
}
