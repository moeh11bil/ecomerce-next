import { Router, Request, Response } from "express"
import prisma from "../lib/prisma"
import { authMiddleware } from "../lib/middleware"

const router = Router()
router.use(authMiddleware)

router.get("/", async (req: Request, res: Response) => {
  const notifications = await prisma.notification.findMany({
    where: { userId: req.user!.userId },
    orderBy: { createdAt: "desc" },
  })
  res.json(notifications)
})

router.patch("/:id/read", async (req: Request, res: Response) => {
  const existing = await prisma.notification.findFirst({
    where: { id: req.params.id, userId: req.user!.userId },
  })
  if (!existing) {
    res.status(404).json({ error: "Notifikasi tidak ditemukan" })
    return
  }
  await prisma.notification.update({
    where: { id: req.params.id },
    data: { isRead: true },
  })
  res.json({ message: "Notifikasi ditandai sudah dibaca" })
})

router.delete("/:id", async (req: Request, res: Response) => {
  const existing = await prisma.notification.findFirst({
    where: { id: req.params.id, userId: req.user!.userId },
  })
  if (!existing) {
    res.status(404).json({ error: "Notifikasi tidak ditemukan" })
    return
  }
  await prisma.notification.delete({ where: { id: req.params.id } })
  res.json({ message: "Notifikasi berhasil dihapus" })
})

export default router
