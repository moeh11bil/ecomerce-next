"use client"
import { useState, useEffect } from "react"
import ProductCard from "@/components/product/ProductCard"
import { Search } from "lucide-react"
import { Button } from "@/components/ui/Button"
import { api } from "@/lib/api"
import { Product, Category } from "@/lib/types"

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [selectedCategory, setSelectedCategory] = useState("Semua")
  const [searchTerm, setSearchTerm] = useState("")
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [limit] = useState(8)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      try {
        const categoryFilter = selectedCategory === "Semua" ? "" : selectedCategory
        const data = await api.products.list(1, 1000, categoryFilter)
        const filtered = data.products.filter((p) => 
          p.name.toLowerCase().includes(searchTerm.toLowerCase())
        )
        if (!cancelled) {
          setTotalPages(Math.ceil(filtered.length / limit))
          setProducts(filtered.slice((page - 1) * limit, page * limit))
        }
      } catch {
        if (!cancelled) console.error("Failed to fetch products")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [page, selectedCategory, searchTerm, limit])

  useEffect(() => {
    api.categories.list(1, 100).then(data => setCategories([{ id: "", name: "Semua" }, ...data.categories]))
  }, [])

  return (
    <section className="py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
            Koleksi Produk
          </h1>
          <p className="text-gray-500 mt-2">Temukan produk favoritmu dengan harga terbaik</p>
        </div>

        <div className="flex flex-col lg:flex-row justify-between gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Cari produk..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
              className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
            {categories.map((cat) => (
              <button
                key={cat.name}
                onClick={() => { setSelectedCategory(cat.name); setPage(1); }}
                className={`px-4 py-2 text-sm font-medium rounded-full transition-all duration-200 ${
                  selectedCategory === cat.name
                    ? "bg-blue-600 text-white shadow-md shadow-blue-200"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {cat.name}
              </button>
            ))}
        </div>

        {loading ? (
          <div>Memuat produk...</div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              {products.map((product, idx) => (
                <div key={product.id} className="animate-fade-in-up" style={{ animationDelay: `${idx * 0.05}s` }}>
                  <ProductCard product={product} />
                </div>
              ))}
            </div>

            <div className="flex justify-center items-center gap-4 mt-12">
              <Button disabled={page === 1} onClick={() => setPage(page - 1)} variant="secondary">Previous</Button>
              <span className="text-sm">Page {page} of {totalPages || 1}</span>
              <Button disabled={page >= totalPages} onClick={() => setPage(page + 1)} variant="secondary">Next</Button>
            </div>
          </>
        )}
      </div>
    </section>
  )
}