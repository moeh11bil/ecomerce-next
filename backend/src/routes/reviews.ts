import { Router, Request, Response } from "express"
import { z } from "zod"
import prisma from "../lib/prisma"
import { authMiddleware, adminMiddleware } from "../lib/middleware"

const router = Router()

const createReviewSchema = z.object({
  orderId: z.string(),
  productId: z.string(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
})

// Public — get reviews for a product
router.get("/product/:productId", async (req: Request, res: Response) => {
  const { productId } = req.params
  const limit = Math.min(parseInt(req.query.limit as string) || 10, 50)
  const skip = (parseInt(req.query.page as string) || 1 - 1) * limit
  const reviews = await prisma.review.findMany({
    where: { productId },
    select: {
      id: true,
      rating: true,
      comment: true,
      createdAt: true,
      user: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    skip,
    take: limit,
  })
  res.json(reviews)
})

router.get("/", authMiddleware, async (req: Request, res: Response) => {
  const reviews = await prisma.review.findMany({
    where: { userId: req.user!.userId },
    select: { orderId: true, productId: true, rating: true, comment: true, createdAt: true },
  })
  res.json(reviews)
})

router.post("/recalculate", adminMiddleware, async (_req: Request, res: Response) => {
  const products = await prisma.product.findMany({ select: { id: true } })
  for (const p of products) {
    const allReviews = await prisma.review.findMany({ where: { productId: p.id }, select: { rating: true } })
    const avgRating = allReviews.length > 0
      ? Math.round((allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length) * 10) / 10
      : 0
    await prisma.product.update({ where: { id: p.id }, data: { rating: avgRating } })
  }
  res.json({ message: `Berhasil memperbarui ${products.length} produk` })
})

router.post("/", authMiddleware, async (req: Request, res: Response) => {
  const parsed = createReviewSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: "Data tidak valid", details: parsed.error.flatten() })
    return
  }

  const { orderId, productId, rating, comment } = parsed.data
  const userId = req.user!.userId

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
  })
  if (!order) {
    res.status(404).json({ error: "Pesanan tidak ditemukan" })
    return
  }

  if (order.status !== "selesai") {
    res.status(400).json({ error: "Hanya pesanan selesai yang bisa diulas" })
    return
  }

  const existing = await prisma.review.findUnique({
    where: { userId_productId_orderId: { userId, productId, orderId } },
  })
  if (existing) {
    res.status(409).json({ error: "Produk sudah pernah diulas" })
    return
  }

  const review = await prisma.review.create({
    data: { userId, productId, orderId, rating, comment },
  })

  const allReviews = await prisma.review.findMany({
    where: { productId },
    select: { rating: true },
  })
  const avgRating = Math.round((allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length) * 10) / 10
  await prisma.product.update({ where: { id: productId }, data: { rating: avgRating } })

  res.status(201).json(review)
})

export default router
