import { Router, Request, Response } from "express"
import { z } from "zod"
import prisma from "../lib/prisma"
import { adminMiddleware } from "../lib/middleware"

const router = Router()

const categorySchema = z.object({
  name: z.string().min(1).max(100),
})

router.get("/", async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1
  const limit = parseInt(req.query.limit as string) || 10
  const search = req.query.search as string
  const skip = (page - 1) * limit

  const where = search ? { name: { contains: search } } : {}

  const [categories, total] = await Promise.all([
    prisma.category.findMany({ where, skip, take: limit }),
    prisma.category.count({ where })
  ])
  
  res.json({ categories, total, page, limit })
})

router.post("/", adminMiddleware, async (req: Request, res: Response) => {
  const parsed = categorySchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: "Data tidak valid", details: parsed.error.flatten() })
    return
  }
  try {
    const category = await prisma.category.create({ data: { name: parsed.data.name } })
    res.json(category)
  } catch {
    res.status(500).json({ error: "Failed to create category" })
  }
})

router.put("/:id", adminMiddleware, async (req: Request, res: Response) => {
  const parsed = categorySchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: "Data tidak valid", details: parsed.error.flatten() })
    return
  }
  const { id } = req.params
  try {
    const category = await prisma.category.update({
      where: { id },
      data: { name: parsed.data.name }
    })
    res.json(category)
  } catch {
    res.status(500).json({ error: "Failed to update category" })
  }
})

router.delete("/:id", adminMiddleware, async (req: Request, res: Response) => {
  const { id } = req.params
  try {
    await prisma.category.delete({ where: { id } })
    res.json({ message: "Category deleted" })
  } catch {
    res.status(500).json({ error: "Failed to delete category" })
  }
})

export default router