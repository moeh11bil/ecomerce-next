import { Router, Request, Response } from "express"
import { z } from "zod"
import prisma from "../lib/prisma"
import { adminMiddleware } from "../lib/middleware"
import fs from "fs"
import path from "path"

const router = Router()

const productSchema = z.object({
  name: z.string().min(1),
  price: z.number().int().positive(),
  description: z.string().optional(),
  image: z.string().min(1),
  category: z.string().optional(),
  stock: z.number().int().min(0),
  rating: z.number().min(0).max(5).optional(),
})

const slugify = (text: string) => text.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '')

router.get("/", async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1
  const limit = parseInt(req.query.limit as string) || 10
  const skip = (page - 1) * limit
  const categoryName = req.query.category as string

  const where = categoryName ? { category: { name: categoryName } } : {}

  const [products, total] = await Promise.all([
    prisma.product.findMany({ 
      where, 
      skip, 
      take: limit,
      include: { category: true }
    }),
    prisma.product.count({ where })
  ])
  
  res.json({ products, total, page, limit })
})

router.post("/", adminMiddleware, async (req: Request, res: Response) => {
  const parsed = productSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: "Data tidak valid", details: parsed.error.flatten() })
    return
  }

  const { name, price, description, image, category, stock, rating } = parsed.data
  const slug = slugify(name)
  try {
    // Ensure slug uniqueness
    let finalSlug = slug
    let counter = 1
    while (await prisma.product.findUnique({ where: { slug: finalSlug } })) {
      finalSlug = `${slug}-${counter++}`
    }

    const categoryRecord = await prisma.category.findUnique({ where: { name: category } })

    const product = await prisma.product.create({
      data: {
        name,
        price: Number(price),
        description: description || "",
        image,
        category: categoryRecord ? { connect: { id: categoryRecord.id } } : undefined,
        stock: Number(stock),
        rating: Number(rating) || 0,
        slug: finalSlug,
      },
    })
    res.json(product)
  } catch (error) {
    console.error("Error creating product:", error)
    res.status(500).json({ error: "Failed to create product" })
  }
})

router.put("/:id", adminMiddleware, async (req: Request, res: Response) => {
  const parsed = productSchema.partial().safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: "Data tidak valid", details: parsed.error.flatten() })
    return
  }

  const { id } = req.params
  const data = parsed.data
  try {
    const existingProduct = await prisma.product.findUnique({ where: { id } })
    if (existingProduct && existingProduct.image && data.image && existingProduct.image !== data.image) {
      const filename = path.basename(existingProduct.image)
      const filePath = path.join(__dirname, "../../uploads", filename)
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath)
      }
    }

    const categoryRecord = data.category ? await prisma.category.findUnique({ where: { name: data.category } }) : null

    const updateData: Record<string, unknown> = {}
    if (data.name !== undefined) updateData.name = data.name
    if (data.price !== undefined) updateData.price = data.price
    if (data.description !== undefined) updateData.description = data.description
    if (data.image !== undefined) updateData.image = data.image
    if (data.stock !== undefined) updateData.stock = data.stock
    if (data.rating !== undefined) updateData.rating = data.rating
    if (categoryRecord) updateData.categoryId = categoryRecord.id

    const product = await prisma.product.update({
      where: { id },
      data: updateData,
    })
    res.json(product)
  } catch (error) {
    console.error("Error updating product:", error)
    res.status(500).json({ error: "Failed to update product" })
  }
})

router.delete("/:id", adminMiddleware, async (req: Request, res: Response) => {
  const { id } = req.params
  try {
    const product = await prisma.product.findUnique({ where: { id } })
    if (product && product.image) {
      const filename = path.basename(product.image)
      const filePath = path.join(__dirname, "../../uploads", filename)
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath)
      }
    }
    await prisma.product.delete({
      where: { id },
    })
    res.json({ message: "Product deleted successfully" })
  } catch (error) {
    console.error("Error deleting product:", error)
    res.status(500).json({ error: "Failed to delete product" })
  }
})

router.get("/:slug", async (req: Request, res: Response) => {
  const product = await prisma.product.findUnique({
    where: { slug: req.params.slug },
  })
  if (!product) {
    res.status(404).json({ error: "Product not found" })
    return
  }
  res.json(product)
})

export default router
