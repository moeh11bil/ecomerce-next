"use client"
import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { X } from "lucide-react"
import { Button } from "@/components/ui/Button"

interface ConfirmModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: string
  confirmLabel?: string
  confirmClass?: string
}

export default function ConfirmModal({ isOpen, onClose, onConfirm, title, message, confirmLabel = "Hapus", confirmClass }: ConfirmModalProps) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), []) // eslint-disable-line react-hooks/set-state-in-effect

  if (!isOpen || !mounted) return null

  const content = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 w-screen h-screen">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 relative">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-900">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        <p className="text-gray-600 mb-6">{message}</p>
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onClose}>Batal</Button>
          <Button onClick={() => { onConfirm(); onClose(); }} className={`flex-1 ${confirmClass || "bg-red-600 hover:bg-red-700"}`}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  )

  return createPortal(content, document.body)
}
