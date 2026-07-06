"use client"
import { X } from "lucide-react"
import { Category } from "@/lib/types"

interface CategoryModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (category: Category) => void
  category: Category | null
}

export default function CategoryModal({ isOpen, onClose, onSave, category }: CategoryModalProps) {
  if (!isOpen) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const formData = new FormData(e.target as HTMLFormElement)
    const name = formData.get("name") as string
    onSave({ id: "", ...category, name })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">{category ? "Edit Kategori" : "Tambah Kategori"}</h2>
          <button onClick={onClose}><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input 
            name="name" 
            defaultValue={category?.name} 
            placeholder="Nama Kategori" 
            className="w-full p-2 border border-gray-200 rounded-xl" 
            required 
          />
          <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded-xl hover:bg-blue-700">Simpan</button>
        </form>
      </div>
    </div>
  )
}