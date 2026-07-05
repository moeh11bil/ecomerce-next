import { Router, Request, Response } from "express"
import bcrypt from "bcryptjs"
import prisma from "../lib/prisma"
import { adminMiddleware } from "../lib/middleware"
import { sendToUser } from "../lib/websocket"
import { sendEmail, orderStatusEmailTemplate } from "../lib/email"

const router = Router()

router.use(adminMiddleware)

router.get("/orders/count", async (req: Request, res: Response) => {
  const status = req.query.status as string
  const notStatus = req.query.notStatus as string
  const where: Record<string, unknown> = {}
  if (status) where.status = status
  if (notStatus) where.NOT = { status: { in: notStatus.split(",") } }
  const count = await prisma.order.count({ where: where as never })
  res.json({ count })
})

router.get("/orders", async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1
  const limit = parseInt(req.query.limit as string) || 10
  const search = req.query.search as string
  const status = req.query.status as string
  const skip = (page - 1) * limit

  const where: Record<string, unknown> = {}

  if (status && status !== "semua") {
    where.status = status
  }

  if (search) {
    where.OR = [
      { id: { contains: search } },
      { user: { name: { contains: search } } },
      { user: { email: { contains: search } } },
    ]
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip,
      take: limit,
      include: {
        user: { select: { id: true, name: true, email: true } },
        items: {
          include: { product: { select: { id: true, name: true, slug: true, image: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.count({ where }),
  ])

  res.json({ orders, total, page, limit })
})

router.get("/users", async (req: Request, res: Response) => {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  })
  res.json({ users })
})

router.patch("/users/:id/password", async (req: Request, res: Response) => {
  const { id } = req.params
  const { password } = req.body

  if (!password || password.length < 8) {
    res.status(400).json({ error: "Password minimal 8 karakter" })
    return
  }

  const user = await prisma.user.findUnique({ where: { id } })
  if (!user) {
    res.status(404).json({ error: "User tidak ditemukan" })
    return
  }

  const passwordHash = await bcrypt.hash(password, 10)
  await prisma.user.update({ where: { id }, data: { passwordHash } })
  res.json({ message: "Password berhasil diperbarui" })
})

router.patch("/users/:id/role", async (req: Request, res: Response) => {
  const { id } = req.params
  const { role } = req.body

  const validRoles = ["user", "admin", "pedagang"]
  if (!validRoles.includes(role)) {
    res.status(400).json({ error: "Role tidak valid" })
    return
  }

  const user = await prisma.user.findUnique({ where: { id } })
  if (!user) {
    res.status(404).json({ error: "User tidak ditemukan" })
    return
  }

  await prisma.user.update({ where: { id }, data: { role } })
  res.json({ message: "Role berhasil diperbarui" })
})

router.patch("/orders/:id/status", async (req: Request, res: Response) => {
  const { id } = req.params
  const { status, deliveryPhoto } = req.body

  const validStatuses = ["pending", "menunggu_konfirmasi", "diproses", "dikirim", "selesai", "dibatalkan"]
  if (!validStatuses.includes(status)) {
    res.status(400).json({ error: "Status tidak valid" })
    return
  }

  const allowedTransitions: Record<string, string[]> = {
    pending: ["menunggu_konfirmasi", "dibatalkan"],
    menunggu_konfirmasi: ["diproses", "pending", "dibatalkan"],
    diproses: ["dikirim", "dibatalkan"],
    dikirim: ["selesai", "dibatalkan"],
    selesai: [],
    dibatalkan: [],
  }

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      user: true,
      items: { include: { product: { select: { id: true, stock: true } } } },
    },
  })
  if (!order) {
    res.status(404).json({ error: "Pesanan tidak ditemukan" })
    return
  }

  if (!allowedTransitions[order.status]?.includes(status)) {
    res.status(400).json({ error: `Tidak bisa mengubah status dari "${order.status}" ke "${status}"` })
    return
  }

  const data: Record<string, string> = { status }
  if (deliveryPhoto) data.deliveryPhoto = deliveryPhoto

  await prisma.order.update({ where: { id }, data })

  // Stock management
  const processedStatuses = ["diproses", "dikirim", "selesai"]
  if (status === "diproses" && !processedStatuses.includes(order.status)) {
    for (const item of order.items) {
      await prisma.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity } },
      })
    }
  } else if (status === "dibatalkan" && processedStatuses.includes(order.status)) {
    for (const item of order.items) {
      await prisma.product.update({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } },
      })
    }
  }

  sendToUser(order.userId, "order_status", {
    orderId: order.id,
    status,
    paymentProof: order.paymentProof,
  })

  const statusLabels: Record<string, string> = {
    pending: "Menunggu Pembayaran",
    menunggu_konfirmasi: "Menunggu Konfirmasi",
    diproses: "Diproses",
    dikirim: "Dikirim",
    selesai: "Selesai",
    dibatalkan: "Dibatalkan",
  }
  const setting = await prisma.notificationSetting.findUnique({
    where: { userId: order.userId },
  })
  if (!setting || setting.orderStatus) {
    const notif = await prisma.notification.create({
      data: {
        userId: order.userId,
        type: "order_status",
        title: "Status Pesanan Berubah",
        message: `Pesanan #${order.id.slice(0, 8)} sekarang berstatus "${statusLabels[status] || status}"`,
        relatedId: order.id,
      },
    })
    sendToUser(order.userId, "notification", {
      id: notif.id,
notificationType: notif.type,
      title: notif.title,
      message: notif.message,
      relatedId: notif.relatedId,
      isRead: notif.isRead,
      createdAt: notif.createdAt.toISOString(),
    })
  }

  const userWithSettings = await prisma.user.findUnique({
    where: { id: order.userId },
    select: { email: true, notification: true },
  })
  if (userWithSettings?.notification?.orderStatus) {
    const storeName = (await prisma.settings.findFirst())?.storeName || "MyShop"
    const { subject, html } = orderStatusEmailTemplate(order.id, status, storeName)
    sendEmail({ to: userWithSettings.email, subject, html }).catch(() => {})
  }

  res.json({ message: "Status berhasil diperbarui" })
})

router.patch("/orders/:id/reject-payment", async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const order = await prisma.order.findUnique({ where: { id }, include: { user: true } })
    if (!order) {
      res.status(404).json({ error: "Pesanan tidak ditemukan" })
      return
    }
    if (order.status !== "menunggu_konfirmasi") {
      res.status(400).json({ error: "Pesanan tidak dalam status menunggu konfirmasi" })
      return
    }
    if (!order.paymentProof) {
      res.status(400).json({ error: "Tidak ada bukti bayar untuk ditolak" })
      return
    }

    await prisma.order.update({
      where: { id },
      data: {
        status: "pending",
        paymentProof: null,
      },
    })

    sendToUser(order.userId, "order_status", {
      orderId: order.id,
      status: "pending",
      paymentProof: null,
    })

    const setting = await prisma.notificationSetting.findUnique({
      where: { userId: order.userId },
    })
    if (!setting || setting.orderStatus) {
      const notif = await prisma.notification.create({
        data: {
          userId: order.userId,
          type: "order_status",
          title: "Bukti Bayar Ditolak",
          message: `Bukti bayar pesanan #${order.id.slice(0, 8)} ditolak. Silakan upload ulang bukti pembayaran.`,
          relatedId: order.id,
        },
      })
      sendToUser(order.userId, "notification", {
        id: notif.id,
        notificationType: notif.type,
        title: notif.title,
        message: notif.message,
        relatedId: notif.relatedId,
        isRead: notif.isRead,
        createdAt: notif.createdAt.toISOString(),
      })
    }

    res.json({ message: "Bukti bayar ditolak, pesanan dikembalikan ke pending" })
  } catch (e) {
    console.error("Reject payment error:", e)
    res.status(500).json({ error: "Gagal menolak bukti bayar" })
  }
})

router.get("/dashboard", async (_req: Request, res: Response) => {
  try {
    const [
      totalRevenue,
      totalOrders,
      totalCustomers,
      totalProducts,
      ordersByStatus,
      lowStockProducts,
      topProducts,
      recentOrders,
      reviewStats,
    ] = await Promise.all([
      // Total revenue from non-cancelled orders
      prisma.order.aggregate({
        _sum: { total: true },
        where: { status: { notIn: ["dibatalkan"] } },
      }),
      // Total orders count
      prisma.order.count(),
      // Total customers
      prisma.user.count({ where: { role: "user" } }),
      // Total products
      prisma.product.count(),
      // Orders grouped by status
      prisma.order.groupBy({
        by: ["status"],
        _count: { status: true },
      }),
      // Low stock products
      prisma.product.findMany({
        where: { stock: { lte: 5 } },
        orderBy: { stock: "asc" },
        take: 5,
        select: { id: true, name: true, stock: true, image: true, price: true },
      }),
      // Top products by quantity sold
      prisma.orderItem.groupBy({
        by: ["productId"],
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 5,
      }),
      // Recent 5 orders
      prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, name: true, email: true } },
          items: { include: { product: { select: { id: true, name: true, image: true } } } },
        },
      }),
      // Review stats
      prisma.review.aggregate({
        _avg: { rating: true },
        _count: { id: true },
      }),
    ])

    // Get product names for top products
    const productIds = topProducts.map(p => p.productId)
    const products = productIds.length > 0
      ? await prisma.product.findMany({ where: { id: { in: productIds } }, select: { id: true, name: true, price: true } })
      : []
    const productMap = new Map(products.map(p => [p.id, p]))

    res.json({
      totalRevenue: totalRevenue._sum.total || 0,
      totalOrders,
      totalCustomers,
      totalProducts,
      ordersByStatus: Object.fromEntries(
        ordersByStatus.map(s => [s.status, s._count.status])
      ),
      lowStockProducts: lowStockProducts.map(p => ({
        id: p.id,
        name: p.name,
        stock: p.stock,
        image: p.image,
        price: p.price,
      })),
      topProducts: topProducts.map(p => ({
        productId: p.productId,
        name: productMap.get(p.productId)?.name || "Unknown",
        totalSold: p._sum.quantity || 0,
      })),
      recentOrders: recentOrders.map(o => ({
        id: o.id,
        status: o.status,
        total: o.total,
        paymentMethod: o.paymentMethod,
        createdAt: o.createdAt.toISOString(),
        user: o.user,
        items: o.items.map(i => ({
          id: i.id,
          quantity: i.quantity,
          price: i.price,
          product: i.product,
        })),
      })),
      avgRating: reviewStats._avg.rating || 0,
      totalReviews: reviewStats._count.id,
    })
  } catch (e) {
    console.error("Dashboard error:", e)
    res.status(500).json({ error: "Gagal memuat data dashboard" })
  }
})

export default router
