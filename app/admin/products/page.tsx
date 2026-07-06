"use client"
import { useState, useEffect } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/Button"
import { Plus, Search, Edit, Trash2, Package } from "lucide-react"
import { api } from "@/lib/api"
import { Product, Category } from "@/lib/types"
import { getSession } from "@/actions/session"
import ProductModal from "@/components/admin/ProductModal"
import ConfirmModal from "@/components/admin/ConfirmModal"
import toast from "react-hot-toast"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api"

export default function AdminProducts() {
  const [token, setToken] = useState<string | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [limit, setLimit] = useState(5)
  const [category, setCategory] = useState("")
  const [categories, setCategories] = useState<Category[]>([])
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    getSession().then(s => { if (s) setToken(s.token) })
  }, [])

  useEffect(() => {
    if (!token) return
    let cancelled = false
    const load = async () => {
      setLoading(true)
      try {
        const [productsData, categoriesData] = await Promise.all([
          api.products.list(page, limit, category),
          api.categories.list(1, 100)
        ])
        if (!cancelled) {
          setProducts(productsData.products)
          setTotalPages(Math.ceil(productsData.total / limit))
          setCategories(categoriesData.categories)
        }
      } catch {
        if (!cancelled) toast.error("Gagal memuat data")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [token, page, limit, category, refreshKey])

  const handleSave = async (product: Product & { image: string | File }) => {
    if (!token) return
    try {
      let imageUrl = product.image as string;

      if (product.image && typeof product.image !== "string") {
        const formData = new FormData();
        formData.append("image", product.image as File);
        
        const res = await fetch(`${API_URL}/upload`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData
        });
        if (!res.ok) throw new Error("Gagal mengunggah gambar");
        const data = await res.json();
        imageUrl = `${API_URL.replace('/api', '')}${data.url}`;
      }
      
      const categoryName = typeof product.category === "string" ? product.category : product.category?.name || ""
      const payload = { ...product, image: imageUrl, category: categoryName }
      
      if (product.id) {
        await api.products.update(product.id, payload, token)
        toast.success("Produk berhasil diperbarui")
      } else {
        await api.products.create(payload, token)
        toast.success("Produk berhasil ditambahkan")
      }

      setRefreshKey(k => k + 1);
    } catch (e) {
      toast.error("Gagal menyimpan produk")
      console.error(e)
    }
  }

  const handleDelete = async () => {
    if (deletingId && token) {
      try {
        const res = await fetch(`${API_URL}/products/${deletingId}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } })
        if (!res.ok) throw new Error("Gagal menghapus produk")
        toast.success("Produk berhasil dihapus")
        setRefreshKey(k => k + 1)
    } catch (e) {
      toast.error("Gagal menghapus produk")
      console.error(e)
      }
    }
  }

  const filteredProducts = products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()))

  if (loading) return <div className="p-6">Loading...</div>

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800">Manajemen Produk</h1>
          <p className="text-gray-500 mt-1">Kelola semua produk toko Anda</p>
        </div>
        <Button onClick={() => { setEditingProduct(null); setIsModalOpen(true); }} variant="primary">
          <Plus className="w-4 h-4 mr-2" /> Tambah Produk
        </Button>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-200 flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Cari produk..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="p-2 border border-gray-200 rounded-xl">
          <option value="">Semua Kategori</option>
          {categories.map(cat => (
            <option key={cat.id} value={cat.name}>{cat.name}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Produk</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Deskripsi</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Harga</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stok</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rating</th>
                <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredProducts.map((product) => (
                <tr key={product.id} className="hover:bg-gray-50 transition">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center text-xl overflow-hidden">
                        {product.image && typeof product.image === 'string' && (
                          product.image.startsWith('http') || product.image.startsWith('/') ? (
                            <Image src={product.image} alt={product.name} width={40} height={40} unoptimized className="w-full h-full object-cover" />
                          ) : (
                            <Package className="w-5 h-5 text-gray-400" />
                          )
                        )}
                        {!product.image && <Package className="w-5 h-5 text-gray-400" />}
                      </div>
                      <span className="font-medium text-gray-800">{product.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-sm text-gray-600 max-w-[200px] truncate">{product.description}</td>
                  <td className="px-5 py-3 text-sm font-semibold text-gray-800">Rp {product.price.toLocaleString()}</td>
                  <td className="px-5 py-3 text-sm text-gray-600">{product.stock}</td>
                  <td className="px-5 py-3 text-sm text-gray-600">{product.rating}</td>
                  <td className="px-5 py-3 flex gap-2">
                    <button onClick={() => { setEditingProduct(product); setIsModalOpen(true); }} className="p-1.5 rounded-lg hover:bg-gray-100">
                      <Edit className="w-4 h-4 text-blue-500" />
                    </button>
                    <button onClick={() => { setDeletingId(product.id); setIsConfirmOpen(true); }} className="p-1.5 rounded-lg hover:bg-gray-100">
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-center items-center gap-4 mt-4 pb-4">
        <select value={limit} onChange={(e) => { setLimit(parseInt(e.target.value)); setPage(1); }} className="p-2 border rounded-xl text-sm">
          <option value={5}>5 per page</option>
          <option value={10}>10 per page</option>
          <option value={20}>20 per page</option>
          <option value={50}>50 per page</option>
        </select>
        <Button disabled={page === 1} onClick={() => setPage(page - 1)} variant="secondary">Previous</Button>
        <span className="text-sm">Page {page} of {totalPages}</span>
        <Button disabled={page === totalPages} onClick={() => setPage(page + 1)} variant="secondary">Next</Button>
      </div>

      <ProductModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        product={editingProduct}
      />
      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleDelete}
        title="Hapus Produk"
        message="Apakah Anda yakin ingin menghapus produk ini? Tindakan ini tidak dapat dibatalkan."
      />
    </div>
  )
}
