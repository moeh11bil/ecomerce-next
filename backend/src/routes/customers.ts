import { Router, Request, Response } from "express"
import prisma from "../lib/prisma"
import { adminMiddleware } from "../lib/middleware"

const router = Router()

router.get("/", adminMiddleware, async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1
  const limit = parseInt(req.query.limit as string) || 10
  const search = req.query.search as string
  const skip = (page - 1) * limit

  const where = {
    role: "user",
    ...(search ? {
      OR: [
        { name: { contains: search } },
        { email: { contains: search } }
      ]
    } : {})
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({ 
      where, 
      skip, 
      take: limit,
      select: { id: true, name: true, email: true, createdAt: true, orders: true }
    }),
    prisma.user.count({ where })
  ])
  
  const formattedUsers = users.map(u => ({
      ...u,
      totalOrders: u.orders.length
  }))

  res.json({ users: formattedUsers, total, page, limit })
})

router.delete("/:id", adminMiddleware, async (req: Request, res: Response) => {
  const { id } = req.params

  const user = await prisma.user.findUnique({ where: { id } })
  if (!user) {
    res.status(404).json({ error: "Pelanggan tidak ditemukan" })
    return
  }

  await prisma.$transaction([
    prisma.orderItem.deleteMany({ where: { order: { userId: id } } }),
    prisma.order.deleteMany({ where: { userId: id } }),
    prisma.address.deleteMany({ where: { userId: id } }),
    prisma.notification.deleteMany({ where: { userId: id } }),
    prisma.notificationSetting.deleteMany({ where: { userId: id } }),
    prisma.wishlistItem.deleteMany({ where: { userId: id } }),
    prisma.user.delete({ where: { id } }),
  ])

  res.json({ message: "Pelanggan berhasil dihapus" })
})

export default router