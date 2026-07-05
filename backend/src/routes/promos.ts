import express from "express"
import { z } from "zod"
import prisma from "../lib/prisma"
import { adminMiddleware } from "../lib/middleware"

const router = express.Router()

const promoSchema = z.object({
  name: z.string().min(1),
  code: z.string().optional(),
  discount: z.string().min(1),
  desc: z.string().optional(),
  isActive: z.boolean(),
  endDate: z.string(),
  productIds: z.array(z.string()).optional(),
})

function calculateDiscount(discountStr: string, subtotal: number): number {
  if (discountStr.includes("%")) {
    const pct = parseFloat(discountStr.replace("%", ""))
    return Math.round(subtotal * (pct / 100))
  }
  return Math.round(parseFloat(discountStr) || 0)
}

async function notifyPromo(promoId: string, name: string, code: string, discount: string) {
  const users = await prisma.user.findMany({
    where: { notification: { promoDiscount: true } },
    select: { id: true },
  })
  if (users.length === 0) return
  await prisma.notification.createMany({
    data: users.map(u => ({
      userId: u.id,
      type: "promo",
      title: "Promo Baru!",
      message: `${name} — diskon ${discount}. Gunakan kode: ${code}`,
      relatedId: promoId,
    })),
  })
}

// Get active product-specific promos (for auto-apply badges on product cards)
router.get("/active", async (_req, res) => {
  const promos = await prisma.promo.findMany({
    where: { isActive: true, endDate: { gte: new Date() }, products: { some: {} } },
    include: { products: { select: { productId: true } } },
  })
  res.json({
    promos: promos.map(p => ({
      id: p.id,
      name: p.name,
      discount: p.discount,
      productIds: p.products.map(pp => pp.productId),
    })),
  })
})

// Get all promos (with associated products)
router.get("/", async (_req, res) => {
  const promos = await prisma.promo.findMany({
    include: {
      products: {
        include: { product: { select: { id: true, name: true, slug: true, image: true, price: true } } },
      },
    },
  })
  res.json({ promos })
})

// Validate promo code
router.post("/validate", async (req, res) => {
  const { code, items } = req.body
  if (!code) {
    res.status(400).json({ valid: false, error: "Kode promo tidak boleh kosong" })
    return
  }

  const promo = await prisma.promo.findUnique({
    where: { code: code.toUpperCase() },
    include: { products: true },
  })
  if (!promo) {
    res.status(404).json({ valid: false, error: "Kode promo tidak ditemukan" })
    return
  }
  if (!promo.isActive) {
    res.status(400).json({ valid: false, error: "Promo sudah tidak aktif" })
    return
  }
  if (new Date(promo.endDate) < new Date()) {
    res.status(400).json({ valid: false, error: "Promo sudah berakhir" })
    return
  }

  // If promo has specific products, calculate discount only on those
  let eligibleSubtotal = 0
  if (promo.products.length > 0) {
    const promoProductIds = new Set(promo.products.map(p => p.productId))
    if (items && Array.isArray(items)) {
      for (const item of items) {
        if (promoProductIds.has(item.productId)) {
          eligibleSubtotal += (item.price || 0) * (item.quantity || 1)
        }
      }
    }
    if (eligibleSubtotal === 0) {
      res.json({ valid: false, error: "Tidak ada produk yang memenuhi syarat promo ini" })
      return
    }
  } else {
    // No specific products = applies to all items
    if (items && Array.isArray(items)) {
      eligibleSubtotal = items.reduce((sum: number, item: { price?: number; quantity?: number }) => sum + (item.price || 0) * (item.quantity || 1), 0)
    }
  }

  const discountAmount = calculateDiscount(promo.discount, eligibleSubtotal)

  res.json({
    valid: true,
    promo: {
      id: promo.id,
      name: promo.name,
      code: promo.code,
      discount: promo.discount,
      productIds: promo.products.map(p => p.productId),
    },
    discount: discountAmount,
  })
})

// Create promo (with optional productIds)
router.post("/", adminMiddleware, async (req, res) => {
  const parsed = promoSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: "Data tidak valid", details: parsed.error.flatten() })
    return
  }

  try {
    const { name, code, discount, desc, isActive, endDate, productIds } = parsed.data
    const promoCode = (code || `PROMO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`).toUpperCase()
    const promo = await prisma.promo.create({
      data: {
        name,
        code: promoCode,
        discount,
        desc: desc || "",
        isActive,
        endDate: new Date(endDate),
        products: productIds?.length
          ? { create: productIds.map((productId: string) => ({ productId })) }
          : undefined,
      },
      include: { products: true },
    })
    notifyPromo(promo.id, name, promoCode, discount).catch(() => {})
    res.json(promo)
  } catch (e) {
    console.error("Create promo error:", e)
    res.status(500).json({ error: "Gagal menyimpan promo" })
  }
})

// Update promo (with optional productIds)
router.put("/:id", adminMiddleware, async (req, res) => {
  const parsed = promoSchema.partial().safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: "Data tidak valid", details: parsed.error.flatten() })
    return
  }

  try {
    const { id } = req.params
    const data = parsed.data
    const old = await prisma.promo.findUnique({ where: { id } })
    if (!old) {
      res.status(404).json({ error: "Promo tidak ditemukan" })
      return
    }
    const promoCode = data.code ? data.code.toUpperCase() : old.code

    const updateData: Record<string, unknown> = {}
    if (data.name !== undefined) updateData.name = data.name
    if (data.discount !== undefined) updateData.discount = data.discount
    if (data.desc !== undefined) updateData.desc = data.desc
    if (data.isActive !== undefined) updateData.isActive = data.isActive
    if (data.endDate !== undefined) updateData.endDate = new Date(data.endDate)
    updateData.code = promoCode

    // Update promo data
    const promo = await prisma.promo.update({
      where: { id },
      data: updateData,
    })

    // Update product associations if provided
    if (data.productIds !== undefined) {
      await prisma.promoProduct.deleteMany({ where: { promoId: id } })
      if (data.productIds.length > 0) {
        await prisma.promoProduct.createMany({
          data: data.productIds.map((productId: string) => ({ promoId: id, productId })),
        })
      }
    }

    if (old && !old.isActive && promo.isActive) {
      notifyPromo(promo.id, promo.name, promo.code, promo.discount).catch(() => {})
    }
    res.json(promo)
  } catch (e) {
    console.error("Update promo error:", e)
    res.status(500).json({ error: "Gagal memperbarui promo" })
  }
})

// Delete promo
router.delete("/:id", adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params
    await prisma.promoProduct.deleteMany({ where: { promoId: id } })
    await prisma.promo.delete({ where: { id } })
    res.json({ message: "Promo deleted" })
  } catch (e) {
    console.error("Delete promo error:", e)
    res.status(500).json({ error: "Gagal menghapus promo" })
  }
})

export default router
