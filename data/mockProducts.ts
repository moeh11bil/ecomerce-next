import { Product } from "@/lib/types"
export const mockProducts: Product[] = [
  { id: "1", slug: "wireless-headphone", name: "Headphone Wireless Pro", price: 1299000, description: "Kualitas suara premium dengan noise cancellation aktif.", image: "https://placehold.co/400x400/2563eb/white?text=Headphone", category: "Elektronik", rating: 4.8, stock: 15 },
  { id: "2", slug: "smartwatch-ultra", name: "Smartwatch Ultra", price: 2499000, description: "Pelacak kesehatan lengkap, tahan air 50m.", image: "https://placehold.co/400x400/dc2626/white?text=Smartwatch", category: "Wearable", rating: 4.6, stock: 8 },
  { id: "3", slug: "mechanical-keyboard", name: "Keyboard Mekanikal RGB", price: 899000, description: "Switch blue tactile, lighting customizable.", image: "https://placehold.co/400x400/059669/white?text=Keyboard", category: "Aksesoris", rating: 4.9, stock: 22 },
]