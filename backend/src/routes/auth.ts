import { Router, Request, Response } from "express"
import bcrypt from "bcryptjs"
import { z } from "zod"
import passport from "passport"
import { Strategy as GoogleStrategy } from "passport-google-oauth20"
import prisma from "../lib/prisma"
import { signToken } from "../lib/jwt"
import { authMiddleware } from "../lib/middleware"

const router = Router()

const loginAttempts = new Map<string, { count: number; resetAt: number }>()
const LOGIN_RATE_LIMIT = 5
const LOGIN_RATE_WINDOW = 15 * 60 * 1000

function isLoginRateLimited(identifier: string): boolean {
  const now = Date.now()
  const record = loginAttempts.get(identifier)
  if (!record || now > record.resetAt) {
    loginAttempts.set(identifier, { count: 1, resetAt: now + LOGIN_RATE_WINDOW })
    return false
  }
  if (record.count >= LOGIN_RATE_LIMIT) return true
  record.count++
  return false
}

// Google Strategy Setup
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: "/api/auth/google/callback",
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          let user = await prisma.user.findUnique({ where: { email: profile.emails![0].value } })
          if (!user) {
            user = await prisma.user.create({
              data: {
                email: profile.emails![0].value,
                name: profile.displayName || "Google User",
                passwordHash: "oauth-user",
              },
            })
          }
          return done(null, user as never)
        } catch (err) {
          return done(err, false)
        }
      }
    )
  )
}

router.get("/google", (req, res, next) => {
  if (!process.env.GOOGLE_CLIENT_ID) {
    res.status(501).json({ error: "Google OAuth belum dikonfigurasi" })
    return
  }
  passport.authenticate("google", { scope: ["profile", "email"], session: false })(req, res, next)
})

router.get(
  "/google/callback",
  (req, res, next) => {
    if (!process.env.GOOGLE_CLIENT_ID) {
      res.status(501).json({ error: "Google OAuth belum dikonfigurasi" })
      return
    }
    passport.authenticate("google", { session: false, failureRedirect: "/login" })(req, res, next)
  },
  (req, res) => {
    const user = req.user as unknown as { id: string; email: string; role: string }
    const token = signToken({ userId: user.id, email: user.email, role: user.role })
    res.redirect(`${process.env.FRONTEND_URL || "http://localhost:3000"}/auth/callback?token=${token}`)
  }
)

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

router.post("/register", async (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: "Format tidak valid", details: parsed.error.flatten() })
    return
  }

  const { name, email, password } = parsed.data

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    res.status(409).json({ error: "Email sudah terdaftar" })
    return
  }

  const passwordHash = await bcrypt.hash(password, 10)
  const user = await prisma.user.create({
    data: { email, name, passwordHash },
  })

  const token = signToken({ userId: user.id, email: user.email, role: user.role })

  res.status(201).json({
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  })
})

router.post("/login", async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: "Format tidak valid", details: parsed.error.flatten() })
    return
  }

  const { email, password } = parsed.data

  if (isLoginRateLimited(email)) {
    res.status(429).json({ error: "Terlalu banyak percobaan. Coba lagi dalam 15 menit." })
    return
  }

  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    res.status(401).json({ error: "Email atau password salah" })
    return
  }

  if (!user.passwordHash) { res.status(401).json({ error: "Email atau password salah" }); return }
  const valid = await bcrypt.compare(password, user.passwordHash)
  if (!valid) {
    res.status(401).json({ error: "Email atau password salah" })
    return
  }

  const token = signToken({ userId: user.id, email: user.email, role: user.role })

  res.json({
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  })
})

router.get("/me", authMiddleware, async (req: Request, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: { id: true, email: true, name: true, role: true, createdAt: true },
  })

  if (!user) {
    res.status(404).json({ error: "User not found" })
    return
  }

  res.json(user)
})

export default router
