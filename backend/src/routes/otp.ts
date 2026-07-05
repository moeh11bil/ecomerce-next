import { Router, Request, Response } from "express"
import prisma from "../lib/prisma"
import { signToken } from "../lib/jwt"
import { sendEmail, otpEmailTemplate } from "../lib/email"

const router = Router()

const otpRequests = new Map<string, { count: number; resetAt: number }>()
const OTP_RATE_LIMIT = 5
const OTP_RATE_WINDOW = 10 * 60 * 1000

function isRateLimited(email: string): boolean {
  const now = Date.now()
  const record = otpRequests.get(email)
  if (!record || now > record.resetAt) {
    otpRequests.set(email, { count: 1, resetAt: now + OTP_RATE_WINDOW })
    return false
  }
  if (record.count >= OTP_RATE_LIMIT) return true
  record.count++
  return false
}

// Request OTP
router.post("/request-otp", async (req: Request, res: Response) => {
  const { email } = req.body
  if (!email || typeof email !== "string") {
    res.status(400).json({ error: "Email tidak valid" })
    return
  }

  if (isRateLimited(email)) {
    res.status(429).json({ error: "Terlalu banyak permintaan. Coba lagi dalam 10 menit." })
    return
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString()
  const otpExpiry = new Date(Date.now() + 10 * 60 * 1000)

  let user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    user = await prisma.user.create({
      data: { email, name: email.split("@")[0] }
    })
  }

  await prisma.user.update({
    where: { email },
    data: { otp, otpExpiry }
  })

  const storeName = (await prisma.settings.findFirst())?.storeName || "MyShop"
  const { subject, html } = otpEmailTemplate(otp, storeName)
  await sendEmail({ to: email, subject, html })

  res.json({ message: "OTP telah dikirim ke email Anda" })
})

// Verify OTP
router.post("/verify-otp", async (req: Request, res: Response) => {
  const { email, otp } = req.body
  if (!email || !otp || typeof email !== "string" || typeof otp !== "string") {
    res.status(400).json({ error: "Data tidak valid" })
    return
  }

  const user = await prisma.user.findUnique({ where: { email } })

  if (!user || user.otp !== otp || !user.otpExpiry || user.otpExpiry < new Date()) {
    res.status(401).json({ error: "OTP tidak valid atau kadaluwarsa" })
    return
  }

  await prisma.user.update({
    where: { email },
    data: { otp: null, otpExpiry: null }
  })

  const token = signToken({ userId: user.id, email: user.email, role: user.role })
  res.json({
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  })
})

export default router
