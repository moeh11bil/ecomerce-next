import { Router, Request, Response } from "express"
import { z } from "zod"
import prisma from "../lib/prisma"
import { authMiddleware } from "../lib/middleware"
import { sendToUser } from "../lib/websocket"

const router = Router()

function calculateDiscount(discountStr: string, subtotal: number): number {
  if (discountStr.includes("%")) {
    const pct = parseFloat(discountStr.replace("%", ""))
    return Math.round(subtotal * (pct / 100))
  }
  return Math.round(parseFloat(discountStr) || 0)
}

const paymentProofSchema = z.object({
  paymentProof: z.string(),
})

const createOrderSchema = z.object({
  items: z.array(z.object({
    productId: z.string(),
    quantity: z.number().int().positive(),
    price: z.number().int().positive(),
  })),
  paymentMethod: z.string().optional(),
  promoCode: z.string().optional(),
  paymentProof: z.string().optional(),
  subtotal: z.number().int().min(0),
  shipping: z.number().int().min(0),
  tax: z.number().int().min(0),
  address: z.object({
    name: z.string().min(1),
    phone: z.string().min(8),
    street: z.string().min(1),
    city: z.string().min(1),
    province: z.string().optional(),
    postalCode: z.string().min(1),
  }).optional(),
})

// Public — track order by ID (no auth needed, supports partial ID match)
router.get("/track/:id", async (req: Request, res: Response) => {
  try {
    if (!req.params.id) {
      res.status(400).json({ error: "ID pesanan tidak valid" })
      return
    }
    const order = await prisma.order.findFirst({
      where: { id: { startsWith: req.params.id } },
      include: {
        items: {
          include: { product: { select: { id: true, name: true, slug: true, image: true } } },
        },
      },
    })

    if (!order) {
      res.status(404).json({ error: "Pesanan tidak ditemukan" })
      return
    }

    res.json({
      id: order.id,
      status: order.status,
      total: order.total,
      discount: order.discount,
      promoCode: order.promoCode,
      paymentMethod: order.paymentMethod,
      addressName: order.addressName,
      addressCity: order.addressCity,
      addressProvince: order.addressProvince,
      createdAt: order.createdAt,
      items: order.items,
    })
  } catch (e) {
    console.error("Track order error:", e)
    res.status(500).json({ error: "Gagal melacak pesanan" })
  }
})

router.use(authMiddleware)

router.post("/", async (req: Request, res: Response) => {
  if (req.user!.role === "admin") {
    res.status(403).json({ error: "Admin tidak dapat melakukan transaksi. Silakan buat akun user biasa untuk belanja." })
    return
  }

  const parsed = createOrderSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: "Data tidak valid", details: parsed.error.flatten() })
    return
  }

  const { items, paymentMethod, promoCode, paymentProof, address, shipping: clientShipping, tax: clientTax } = parsed.data

  // Validate stock and price from database
  const productIds = items.map(i => i.productId)
  const products = await prisma.product.findMany({ where: { id: { in: productIds } } })
  const productMap = new Map(products.map(p => [p.id, p]))

  let dbSubtotal = 0
  for (const item of items) {
    const product = productMap.get(item.productId)
    if (!product) {
      res.status(400).json({ error: `Produk ${item.productId} tidak ditemukan` })
      return
    }
    if (product.stock < item.quantity) {
      res.status(400).json({ error: `Stok "${product.name}" tidak cukup (tersisa ${product.stock})` })
      return
    }
    dbSubtotal += product.price * item.quantity
  }

  let discount = 0
  let promoId: string | null = null

  if (promoCode) {
    const promo = await prisma.promo.findUnique({ where: { code: promoCode.toUpperCase() } })
    if (!promo || !promo.isActive || new Date(promo.endDate) < new Date()) {
      res.status(400).json({ error: "Kode promo tidak valid atau sudah tidak berlaku" })
      return
    }
    discount = calculateDiscount(promo.discount, dbSubtotal)
    promoId = promo.id
  }

  const method = paymentMethod || "bank_transfer"
  const taxableAmount = Math.max(0, dbSubtotal - discount)
  const total = taxableAmount + clientShipping + clientTax

  const order = await prisma.order.create({
    data: {
      userId: req.user!.userId,
      subtotal: dbSubtotal,
      total,
      discount,
      shipping: clientShipping,
      tax: clientTax,
      promoCode: promoCode || null,
      promoId,
      status: method === "cod" ? "diproses" : "pending",
      paymentMethod: method,
      paymentProof: paymentProof || null,
      addressName: address?.name || null,
      addressPhone: address?.phone || null,
      addressStreet: address?.street || null,
      addressCity: address?.city || null,
      addressProvince: address?.province || null,
      addressPostal: address?.postalCode || null,
      items: {
        create: items.map((item) => {
          const product = productMap.get(item.productId)!
          return {
            productId: item.productId,
            quantity: item.quantity,
            price: product.price,
          }
        }),
      },
    },
    include: { items: true },
  })

  // COD: langsung kurangi stok
  if (method === "cod") {
    for (const item of items) {
      await prisma.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity } },
      })
    }
  }

  // Notify admins about new order
  const admins = await prisma.user.findMany({ where: { role: "admin" }, select: { id: true } })
  for (const admin of admins) {
    const notif = await prisma.notification.create({
      data: {
        userId: admin.id,
        type: "order_status",
        title: "Pesanan Baru",
        message: `Pesanan #${order.id.slice(0, 8)} dari ${req.user!.email} — ${method === "cod" ? "COD, langsung diproses" : "menunggu pembayaran"}.`,
        relatedId: order.id,
      },
    })
    sendToUser(admin.id, "notification", {
      id: notif.id, notificationType: notif.type, title: notif.title,
      message: notif.message, relatedId: notif.relatedId,
      isRead: notif.isRead, createdAt: notif.createdAt.toISOString(),
    })
  }

  res.status(201).json(order)
})

router.patch("/:id/payment-proof", async (req: Request, res: Response) => {
  try {
    const parsed = paymentProofSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: "Data tidak valid" })
      return
    }

    const order = await prisma.order.findFirst({
      where: { id: req.params.id, userId: req.user!.userId },
    })

    if (!order) {
      res.status(404).json({ error: "Pesanan tidak ditemukan" })
      return
    }

    const newStatus = order.status === "pending" ? "menunggu_konfirmasi" : order.status
    const updated = await prisma.order.update({
      where: { id: req.params.id },
      data: {
        paymentProof: parsed.data.paymentProof,
        status: newStatus,
      },
    })

    sendToUser(order.userId, "order_status", {
      orderId: order.id,
      status: newStatus,
      paymentProof: parsed.data.paymentProof,
    })

    if (newStatus === "menunggu_konfirmasi") {
      const custNotif = await prisma.notification.create({
        data: {
          userId: order.userId,
          type: "order_status",
          title: "Menunggu Konfirmasi",
          message: `Bukti bayar pesanan #${order.id.slice(0, 8)} berhasil diupload. Silakan tunggu konfirmasi admin.`,
          relatedId: order.id,
        },
      })
      sendToUser(order.userId, "notification", {
        id: custNotif.id,
        notificationType: custNotif.type,
        title: custNotif.title,
        message: custNotif.message,
        relatedId: custNotif.relatedId,
        isRead: custNotif.isRead,
        createdAt: custNotif.createdAt.toISOString(),
      })
    }

    const admins = await prisma.user.findMany({
      where: { role: "admin" },
      select: { id: true },
    })
    for (const admin of admins) {
      const notif = await prisma.notification.create({
        data: {
          userId: admin.id,
          type: "payment_proof",
          title: "Bukti Bayar Baru",
          message: `Pesanan #${order.id.slice(0, 8)} diupload oleh pelanggan. Silakan periksa dan konfirmasi.`,
          relatedId: order.id,
        },
      })
      sendToUser(admin.id, "notification", {
        id: notif.id,
        notificationType: notif.type,
        title: notif.title,
        message: notif.message,
        relatedId: notif.relatedId,
        isRead: notif.isRead,
        createdAt: notif.createdAt.toISOString(),
      })
      sendToUser(admin.id, "order_status", {
        orderId: order.id,
        status: newStatus,
        paymentProof: parsed.data.paymentProof,
      })
    }

    res.json(updated)
  } catch (e) {
    console.error("Payment proof error:", e)
    res.status(500).json({ error: "Gagal menyimpan bukti bayar" })
  }
})

router.get("/", async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1
  const limit = parseInt(req.query.limit as string) || 10
  const skip = (page - 1) * limit

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where: { userId: req.user!.userId },
      include: {
        items: {
          include: { product: true },
        },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.order.count({ where: { userId: req.user!.userId } }),
  ])

  res.json({ orders, total, page, limit })
})

router.get("/:id", async (req: Request, res: Response) => {
  const order = await prisma.order.findFirst({
    where: { id: req.params.id, userId: req.user!.userId },
    include: {
      items: {
        include: { product: true },
      },
    },
  })

  if (!order) {
    res.status(404).json({ error: "Order not found" })
    return
  }

  res.json(order)
})

router.patch("/:id/cancel", async (req: Request, res: Response) => {
  const order = await prisma.order.findFirst({
    where: { id: req.params.id, userId: req.user!.userId },
    include: { items: true },
  })

  if (!order) {
    res.status(404).json({ error: "Pesanan tidak ditemukan" })
    return
  }

  if (order.status !== "pending" && order.status !== "menunggu_konfirmasi") {
    res.status(400).json({ error: "Hanya pesanan pending atau menunggu konfirmasi yang bisa dibatalkan" })
    return
  }

  await prisma.order.update({ where: { id: order.id }, data: { status: "dibatalkan" } })

  sendToUser(order.userId, "order_status", { orderId: order.id, status: "dibatalkan" })

  const notif = await prisma.notification.create({
    data: {
      userId: order.userId,
      type: "order_status",
      title: "Pesanan Dibatalkan",
      message: `Pesanan #${order.id.slice(0, 8)} telah dibatalkan.`,
      relatedId: order.id,
    },
  })
  sendToUser(order.userId, "notification", {
    id: notif.id, notificationType: notif.type, title: notif.title,
    message: notif.message, relatedId: notif.relatedId,
    isRead: notif.isRead, createdAt: notif.createdAt.toISOString(),
  })

  res.json({ message: "Pesanan berhasil dibatalkan" })
})

router.patch("/:id/complete", async (req: Request, res: Response) => {
  const order = await prisma.order.findFirst({
    where: { id: req.params.id, userId: req.user!.userId },
    include: { items: { include: { product: { select: { id: true, stock: true } } } } },
  })

  if (!order) {
    res.status(404).json({ error: "Pesanan tidak ditemukan" })
    return
  }

  if (order.status !== "dikirim") {
    res.status(400).json({ error: "Hanya pesanan yang sedang dikirim yang bisa diselesaikan" })
    return
  }

  await prisma.order.update({ where: { id: order.id }, data: { status: "selesai" } })

  sendToUser(order.userId, "order_status", { orderId: order.id, status: "selesai" })

  const notif = await prisma.notification.create({
    data: {
      userId: order.userId,
      type: "order_status",
      title: "Pesanan Selesai",
      message: `Pesanan #${order.id.slice(0, 8)} telah selesai. Terima kasih!`,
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

  res.json({ message: "Pesanan berhasil diselesaikan" })
})

export default router
