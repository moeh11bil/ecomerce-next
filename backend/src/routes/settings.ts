import { Router, Request, Response } from "express"
import { z } from "zod"
import prisma from "../lib/prisma"
import { adminMiddleware } from "../lib/middleware"

const router = Router()

const settingsSchema = z.object({
  storeName: z.string().min(1).optional(),
  heroImage: z.string().optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().optional(),
  contactAddress: z.string().optional(),
  socialWebsite: z.string().optional(),
  socialFacebook: z.string().optional(),
  socialWhatsapp: z.string().optional(),
  taxEnabled: z.boolean().optional(),
  taxRate: z.number().int().min(0).max(100).optional(),
  shippingFlatRate: z.number().int().min(0).optional(),
  shippingFreeMin: z.number().int().min(0).optional(),
  bankAccounts: z.string().optional(),
  qrisImage: z.string().optional(),
})

// Since settings are global/singletons, we'll store/retrieve one record
router.get("/", async (_req: Request, res: Response) => {
  const settings = await prisma.settings.findFirst()
  if (!settings) {
    res.json({ storeName: "MyShop", heroImage: "", contactEmail: "support@myshop.id", contactPhone: "+62 812 3456 7890", contactAddress: "Jakarta, Indonesia", socialWebsite: "", socialFacebook: "", socialWhatsapp: "", taxEnabled: true, taxRate: 11, shippingFlatRate: 20000, shippingFreeMin: 100000, bankAccounts: "[]", qrisImage: "" })
    return
  }
  res.json(settings)
})

router.post("/", adminMiddleware, async (req: Request, res: Response) => {
  const parsed = settingsSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: "Data tidak valid", details: parsed.error.flatten() })
    return
  }

  try {
    const existing = await prisma.settings.findFirst()
    let settings
    if (existing) {
      settings = await prisma.settings.update({
        where: { id: existing.id },
        data: parsed.data
      })
    } else {
      settings = await prisma.settings.create({
        data: { storeName: "MyShop", heroImage: "", ...parsed.data }
      })
    }
    res.json(settings)
  } catch {
    res.status(500).json({ error: "Gagal menyimpan pengaturan" })
  }
})

export default router
