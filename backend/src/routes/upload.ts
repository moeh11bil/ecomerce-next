import { Router, Request, Response } from "express"
import multer from "multer"
import path from "path"
import sharp from "sharp"
import fs from "fs"
import { authMiddleware } from "../lib/middleware"

const router = Router()
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true)
    } else {
      cb(new Error("Hanya file gambar yang diizinkan"))
    }
  },
})

const uploadsDir = path.resolve("./uploads/")
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true })
}

router.post("/", authMiddleware, upload.single("image"), async (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" })
    return
  }

  const filename = `${Date.now()}.webp`
  const filePath = path.join(uploadsDir, filename)

  try {
    await sharp(req.file.buffer)
      .webp({ quality: 80 })
      .toFile(filePath)

    res.json({ url: `/uploads/${filename}` })
  } catch (error) {
    console.error("Error processing image:", error)
    res.status(500).json({ error: "Failed to process image" })
  }
})

export default router
