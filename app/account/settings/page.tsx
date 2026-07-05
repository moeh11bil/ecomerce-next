"use client"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/Button"
import { ChangePasswordModal } from "@/components/admin/ChangePasswordModal"
import { getSession } from "@/actions/session"

export default function SettingsPage() {
  const [token, setToken] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    getSession().then(session => { if (session) setToken(session.token) })
  }, [])

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm animate-fade-in-up">
      <h2 className="text-xl font-bold mb-6">Pengaturan Akun</h2>
      <div className="space-y-6">
        <div>
          <h4 className="font-semibold text-gray-900 mb-4">Keamanan</h4>
          <Button variant="outline" size="sm" onClick={() => setShowModal(true)}>Ganti Password</Button>
        </div>
      </div>
      <ChangePasswordModal isOpen={showModal} onClose={() => setShowModal(false)} token={token} />
    </div>
  )
}
