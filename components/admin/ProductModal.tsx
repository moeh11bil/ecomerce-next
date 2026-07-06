"use client"
import { X } from "lucide-react"
import Image from "next/image"
import { useState, useEffect } from "react"
import { api } from "@/lib/api"
import { Product, Category } from "@/lib/types"

interface ProductModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (product: Product & { image: string | File }) => void
  product?: Product | null
}

export default function ProductModal({ isOpen, onClose, onSave, product }: ProductModalProps) {
  const [categories, setCategories] = useState<Category[]>([])
  const [selectedCategory, setSelectedCategory] = useState("")
  
  useEffect(() => {
    if (isOpen) {
      api.categories.list().then(data => {
      const cats = data.categories || []
      setCategories(cats)

      // Match categoryId with categories list
      const categoryId = typeof product?.category === "object" && product.category ? product.category.id : null
      const categoryMatch = cats.find((cat) => cat.id === categoryId)
      const initial = categoryMatch ? categoryMatch.name : ""
      setSelectedCategory(initial)
      })    }
  }, [isOpen, product])

  if (!isOpen) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const formData = new FormData(e.target as HTMLFormElement)
    const file = formData.get("image") as File
    const data = Object.fromEntries(formData.entries())

    // Gunakan file baru jika ada, jika tidak gunakan gambar lama
    const imageData = file && file.size > 0 ? file : (product?.image ?? "")
    
    // Explicitly convert numeric values
    const processedData = {
        ...data,
        price: Number(data.price),
        stock: Number(data.stock),
        rating: Number(data.rating),
        category: selectedCategory
    }

    onSave({ ...product, ...processedData, image: imageData } as Product & { image: string | File })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">{product ? "Edit Produk" : "Tambah Produk"}</h2>
          <button onClick={onClose}><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium">Gambar Produk</label>
            {product?.image && (
              <div className="mb-2">
                <Image src={product.image} alt={product.name} width={80} height={80} unoptimized className="w-20 h-20 object-cover rounded-lg" />
              </div>
            )}
            <input 
              name="image" 
              type="file" 
              accept="image/*"
              className="w-full mt-1 p-2 border border-gray-200 rounded-xl" 
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Nama Produk</label>
            <input name="name" defaultValue={product?.name} className="w-full mt-1 p-2 border border-gray-200 rounded-xl" required />
          </div>
          <div>
            <label className="block text-sm font-medium">Deskripsi</label>
            <textarea name="description" defaultValue={product?.description} className="w-full mt-1 p-2 border border-gray-200 rounded-xl" rows={3} />
          </div>
          <div>
            <label className="block text-sm font-medium">Kategori</label>
            <select 
              name="category" 
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full mt-1 p-2 border border-gray-200 rounded-xl" 
              required
            >
              <option value="" disabled>Pilih Kategori</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.name}>{cat.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium">Harga</label>
              <input name="price" type="number" defaultValue={product?.price} className="w-full mt-1 p-2 border border-gray-200 rounded-xl" required />
            </div>
            <div>
              <label className="block text-sm font-medium">Stok</label>
              <input name="stock" type="number" defaultValue={product?.stock} className="w-full mt-1 p-2 border border-gray-200 rounded-xl" required />
            </div>
            <div>
              <label className="block text-sm font-medium">Rating</label>
              <input name="rating" type="number" step="0.1" min="0" max="5" defaultValue={product?.rating || 0} className="w-full mt-1 p-2 border border-gray-200 rounded-xl" required />
            </div>
          </div>
          <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded-xl hover:bg-blue-700">Simpan</button>
        </form>
      </div>
    </div>
  )
}
