process.on("uncaughtException", (err) => console.error("UNCAUGHT EXCEPTION:", err))
process.on("unhandledRejection", (reason) => console.error("UNHANDLED REJECTION:", reason))

import express from "express"
import cors from "cors"
import authRoutes from "./routes/auth"
import productRoutes from "./routes/products"
import orderRoutes from "./routes/orders"
import uploadRoutes from "./routes/upload"
import categoryRoutes from "./routes/categories"
import customerRoutes from "./routes/customers"
import settingsRoutes from "./routes/settings"
import promoRoutes from "./routes/promos"
import otpRoutes from "./routes/otp"
import accountRoutes from "./routes/account"
import adminRoutes from "./routes/admin"
import reviewRoutes from "./routes/reviews"
import notificationRoutes from "./routes/notifications"
import path from "path"
import passport from "passport"
import http from "http"
import { initWebSocket } from "./lib/websocket"
import { startCleanup } from "./lib/cleanup"

const app = express()
const PORT = parseInt(process.env.PORT || "4000", 10)

app.use(cors({ origin: process.env.CORS_ORIGIN?.split(",") || ["http://localhost:3000"], credentials: true }))
app.use(express.json({ limit: "1mb" }))
app.use(passport.initialize())

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff")
  res.setHeader("X-Frame-Options", "DENY")
  res.setHeader("X-XSS-Protection", "1; mode=block")
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin")
  next()
})

app.use("/uploads", express.static(path.join(__dirname, "../uploads")))

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() })
})

app.use("/api/auth", authRoutes)
app.use("/api/products", productRoutes)
app.use("/api/promos", promoRoutes)
app.use("/api/otp", otpRoutes)
app.use("/api/categories", categoryRoutes)
app.use("/api/customers", customerRoutes)
app.use("/api/settings", settingsRoutes)
app.use("/api/orders", orderRoutes)
app.use("/api/upload", uploadRoutes)
app.use("/api/account", accountRoutes)
app.use("/api/admin", adminRoutes)
app.use("/api/reviews", reviewRoutes)
app.use("/api/notifications", notificationRoutes)

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => { // eslint-disable-line @typescript-eslint/no-unused-vars
  console.error("Unhandled error:", err)
  res.status(500).json({ error: "Internal server error" })
})

const server = http.createServer(app)
initWebSocket(server)

server.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`)
  startCleanup()
})
