import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

const products = [
  { slug: "wireless-headphone", name: "Headphone Wireless Pro", price: 1299000, description: "Kualitas suara premium dengan noise cancellation aktif.", image: "https://placehold.co/400x400/2563eb/white?text=Headphone", categoryName: "Elektronik", rating: 4.8, stock: 15 },
  { slug: "smartwatch-ultra", name: "Smartwatch Ultra", price: 2499000, description: "Pelacak kesehatan lengkap, tahan air 50m.", image: "https://placehold.co/400x400/dc2626/white?text=Smartwatch", categoryName: "Wearable", rating: 4.6, stock: 8 },
  { slug: "mechanical-keyboard", name: "Keyboard Mekanikal RGB", price: 899000, description: "Switch blue tactile, lighting customizable.", image: "https://placehold.co/400x400/059669/white?text=Keyboard", categoryName: "Aksesoris", rating: 4.9, stock: 22 },
  { slug: "laptop-pro", name: "Laptop Pro 15", price: 15999000, description: "Performa tinggi untuk kerja dan gaming.", image: "https://placehold.co/400x400/7c3aed/white?text=Laptop", categoryName: "Elektronik", rating: 4.7, stock: 5 },
  { slug: "mouse-gaming", name: "Mouse Gaming RGB", price: 499000, description: "Sensor optik 16000 DPI, 6 tombol programmable.", image: "https://placehold.co/400x400/ea580c/white?text=Mouse", categoryName: "Aksesoris", rating: 4.5, stock: 30 },
  { slug: "tablet-android", name: "Tablet Android 11", price: 3999000, description: "Layar 11 inci, baterai tahan seharian.", image: "https://placehold.co/400x400/0891b2/white?text=Tablet", categoryName: "Elektronik", rating: 4.4, stock: 12 },
  { slug: "earbuds-tws", name: "Earbuds TWS Pro", price: 799000, description: "Suara jernih dengan ANC dan water resistant.", image: "https://placehold.co/400x400/be185d/white?text=Earbuds", categoryName: "Wearable", rating: 4.3, stock: 18 },
  { slug: "webcam-hd", name: "Webcam HD 1080p", price: 349000, description: "Kualitas video jernih untuk meeting online.", image: "https://placehold.co/400x400/65a30d/white?text=Webcam", categoryName: "Aksesoris", rating: 4.2, stock: 25 },
]

async function main() {
  console.log("Seeding database...")

  for (const { categoryName, ...product } of products) {
    const category = await prisma.category.findUnique({ where: { name: categoryName } })
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: { ...product, category: category ? { connect: { id: category.id } } : undefined },
      create: { ...product, category: category ? { connect: { id: category.id } } : undefined },
    })
  }

  console.log(`Seeded ${products.length} products`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
