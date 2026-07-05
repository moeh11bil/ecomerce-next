import { Router, Request, Response } from "express"
import bcrypt from "bcryptjs"
import { z } from "zod"
import prisma from "../lib/prisma"
import { authMiddleware } from "../lib/middleware"
import { sendToUser } from "../lib/websocket"
import { sendEmail, passwordChangedEmailTemplate } from "../lib/email"

const router = Router()
router.use(authMiddleware)

const updateProfileSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().optional(),
})

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
})

const addressSchema = z.object({
  label: z.string().optional(),
  name: z.string().min(2),
  phone: z.string().min(8),
  street: z.string().min(5),
  city: z.string().min(2),
  province: z.string().min(2),
  postalCode: z.string().min(3),
  isPrimary: z.boolean().optional(),
})

const notificationSchema = z.object({
  orderStatus: z.boolean().optional(),
  promoDiscount: z.boolean().optional(),
  accountUpdate: z.boolean().optional(),
  emailNotification: z.boolean().optional(),
})

// Profile
router.get("/profile", async (req: Request, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: {
      id: true, email: true, name: true, phone: true, role: true, createdAt: true,
      _count: { select: { orders: true } },
      orders: { select: { total: true, status: true } },
      wishlist: { select: { id: true } },
    },
  })
  if (!user) { res.status(404).json({ error: "User not found" }); return }
  const totalSpending = user.orders.reduce((sum, o) => sum + (o.status === "selesai" ? o.total : 0), 0)
  const completedOrders = user.orders.filter(o => o.status === "selesai").length
  res.json({
    id: user.id, email: user.email, name: user.name, phone: user.phone,
    role: user.role, createdAt: user.createdAt,
    totalOrders: user._count.orders,
    completedOrders,
    totalSpending,
    wishlistCount: user.wishlist.length,
  })
})

router.put("/profile", async (req: Request, res: Response) => {
  const parsed = updateProfileSchema.safeParse(req.body)
  if (!parsed.success) { res.status(400).json({ error: "Data tidak valid", details: parsed.error.flatten() }); return }
  const user = await prisma.user.update({
    where: { id: req.user!.userId },
    data: parsed.data,
    select: { id: true, email: true, name: true, phone: true, role: true },
  })
  res.json(user)
})

router.put("/password", async (req: Request, res: Response) => {
  const parsed = changePasswordSchema.safeParse(req.body)
  if (!parsed.success) { res.status(400).json({ error: "Data tidak valid", details: parsed.error.flatten() }); return }
  const user = await prisma.user.findUnique({ where: { id: req.user!.userId } })
  if (!user?.passwordHash) { res.status(400).json({ error: "Akun ini tidak memiliki password" }); return }
  const valid = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash)
  if (!valid) { res.status(401).json({ error: "Password saat ini salah" }); return }
  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10)
  await prisma.user.update({ where: { id: req.user!.userId }, data: { passwordHash } })
  const setting = await prisma.notificationSetting.findUnique({ where: { userId: req.user!.userId } })
  if (!setting || setting.accountUpdate) {
    const notif = await prisma.notification.create({
      data: {
        userId: req.user!.userId,
        type: "account",
        title: "Password Diubah",
        message: "Password akun Anda baru saja diubah. Jika ini bukan Anda, segera hubungi kami.",
      },
    })
    sendToUser(req.user!.userId, "notification", {
      id: notif.id,
      notificationType: notif.type,
      title: notif.title,
      message: notif.message,
      relatedId: notif.relatedId,
      isRead: notif.isRead,
      createdAt: notif.createdAt.toISOString(),
    })
  }
  
  const storeName = (await prisma.settings.findFirst())?.storeName || "MyShop"
  const { subject, html } = passwordChangedEmailTemplate(storeName)
  sendEmail({ to: user.email, subject, html }).catch(() => {})

  res.json({ message: "Password berhasil diubah" })
})

// Addresses
router.get("/addresses", async (req: Request, res: Response) => {
  const addresses = await prisma.address.findMany({
    where: { userId: req.user!.userId },
    orderBy: [{ isPrimary: "desc" }, { id: "desc" }],
  })
  res.json(addresses)
})

router.post("/addresses", async (req: Request, res: Response) => {
  const parsed = addressSchema.safeParse(req.body)
  if (!parsed.success) { res.status(400).json({ error: "Data tidak valid", details: parsed.error.flatten() }); return }
  const { isPrimary, ...data } = parsed.data
  if (isPrimary) {
    await prisma.address.updateMany({ where: { userId: req.user!.userId }, data: { isPrimary: false } })
  }
  const address = await prisma.address.create({
    data: { ...data, isPrimary: isPrimary || false, userId: req.user!.userId },
  })
  res.status(201).json(address)
})

const addressUpdateSchema = z.object({
  label: z.string().optional(),
  name: z.string().min(2).optional(),
  phone: z.string().min(8).optional(),
  street: z.string().min(5).optional(),
  city: z.string().min(2).optional(),
  province: z.string().min(2).optional(),
  postalCode: z.string().min(3).optional(),
  isPrimary: z.boolean().optional(),
})

router.put("/addresses/:id", async (req: Request, res: Response) => {
  const existing = await prisma.address.findFirst({ where: { id: req.params.id, userId: req.user!.userId } })
  if (!existing) { res.status(404).json({ error: "Alamat tidak ditemukan" }); return }
  const parsed = addressUpdateSchema.safeParse(req.body)
  if (!parsed.success) { res.status(400).json({ error: "Data tidak valid", details: parsed.error.flatten() }); return }
  const { isPrimary, ...data } = parsed.data
  if (isPrimary) {
    await prisma.address.updateMany({ where: { userId: req.user!.userId }, data: { isPrimary: false } })
  }
  const address = await prisma.address.update({
    where: { id: req.params.id },
    data: { ...data, isPrimary: isPrimary || false },
  })
  res.json(address)
})

router.delete("/addresses/:id", async (req: Request, res: Response) => {
  const existing = await prisma.address.findFirst({ where: { id: req.params.id, userId: req.user!.userId } })
  if (!existing) { res.status(404).json({ error: "Alamat tidak ditemukan" }); return }
  await prisma.address.delete({ where: { id: req.params.id } })
  res.json({ message: "Alamat berhasil dihapus" })
})

// Wishlist
router.get("/wishlist", async (req: Request, res: Response) => {
  const items = await prisma.wishlistItem.findMany({
    where: { userId: req.user!.userId },
    include: { product: true },
    orderBy: { createdAt: "desc" },
  })
  res.json(items)
})

router.post("/wishlist", async (req: Request, res: Response) => {
  const parsed = z.object({ productId: z.string() }).safeParse(req.body)
  if (!parsed.success) { res.status(400).json({ error: "Data tidak valid" }); return }
  const existing = await prisma.wishlistItem.findUnique({
    where: { userId_productId: { userId: req.user!.userId, productId: parsed.data.productId } },
  })
  if (existing) { res.status(409).json({ error: "Produk sudah di wishlist" }); return }
  const item = await prisma.wishlistItem.create({
    data: { userId: req.user!.userId, productId: parsed.data.productId },
    include: { product: true },
  })
  res.status(201).json(item)
})

router.delete("/wishlist/:id", async (req: Request, res: Response) => {
  const existing = await prisma.wishlistItem.findFirst({ where: { id: req.params.id, userId: req.user!.userId } })
  if (!existing) { res.status(404).json({ error: "Item tidak ditemukan" }); return }
  await prisma.wishlistItem.delete({ where: { id: req.params.id } })
  res.json({ message: "Item dihapus dari wishlist" })
})

// Notifications
router.get("/notifications", async (req: Request, res: Response) => {
  let settings = await prisma.notificationSetting.findUnique({ where: { userId: req.user!.userId } })
  if (!settings) {
    settings = await prisma.notificationSetting.create({ data: { userId: req.user!.userId } })
  }
  res.json(settings)
})

router.patch("/notifications/:id/read", async (req: Request, res: Response) => {
  const { id } = req.params
  const notification = await prisma.notification.findFirst({ where: { id, userId: req.user!.userId } })
  if (!notification) { res.status(404).json({ error: "Notifikasi tidak ditemukan" }); return }
  await prisma.notification.update({ where: { id }, data: { isRead: true } })
  res.json({ message: "Notifikasi ditandai sudah dibaca" })
})

router.get("/notifications/unread-count", async (req: Request, res: Response) => {
  const count = await prisma.notification.count({
    where: { userId: req.user!.userId, isRead: false },
  })
  res.json({ count })
})

router.get("/notifications/history", async (req: Request, res: Response) => {
  const notifications = await prisma.notification.findMany({
    where: { userId: req.user!.userId },
    orderBy: { createdAt: "desc" },
  })
  res.json(notifications)
})

router.put("/notifications", async (req: Request, res: Response) => {
  const parsed = notificationSchema.safeParse(req.body)
  if (!parsed.success) { res.status(400).json({ error: "Data tidak valid", details: parsed.error.flatten() }); return }
  const settings = await prisma.notificationSetting.upsert({
    where: { userId: req.user!.userId },
    update: parsed.data,
    create: { userId: req.user!.userId, ...parsed.data },
  })
  res.json(settings)
})

export default router
