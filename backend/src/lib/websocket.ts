import { WebSocketServer, WebSocket } from "ws"
import { IncomingMessage } from "http"
import jwt from "jsonwebtoken"
import { Server } from "http"

const JWT_SECRET = process.env.JWT_SECRET || "fallback-secret"

const userSockets = new Map<string, Set<WebSocket>>()
const HEARTBEAT_INTERVAL = 30_000

export function initWebSocket(server: Server) {
  const wss = new WebSocketServer({ server, path: "/ws" })

  const heartbeat = setInterval(() => {
    wss.clients.forEach((ws) => {
      if ((ws as WebSocket & { isAlive?: boolean }).isAlive === false) {
        ws.terminate()
        return
      }
      (ws as WebSocket & { isAlive: boolean }).isAlive = false
      ws.ping()
    })
  }, HEARTBEAT_INTERVAL)

  wss.on("close", () => clearInterval(heartbeat))

  wss.on("connection", (ws: WebSocket, req: IncomingMessage) => {
    (ws as WebSocket & { isAlive: boolean }).isAlive = true
    ws.on("pong", () => {
      (ws as WebSocket & { isAlive: boolean }).isAlive = true
    })

    const url = new URL(req.url || "", "http://localhost")
    const token = url.searchParams.get("token")

    if (!token) {
      ws.close(4001, "Unauthorized")
      return
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string }
      const userId = decoded.userId

      if (!userSockets.has(userId)) {
        userSockets.set(userId, new Set())
      }
      userSockets.get(userId)!.add(ws)

      ws.on("close", () => {
        const sockets = userSockets.get(userId)
        if (sockets) {
          sockets.delete(ws)
          if (sockets.size === 0) userSockets.delete(userId)
        }
      })

      ws.on("error", () => {
        const sockets = userSockets.get(userId)
        if (sockets) {
          sockets.delete(ws)
          if (sockets.size === 0) userSockets.delete(userId)
        }
      })

      ws.send(JSON.stringify({ type: "connected", userId }))
    } catch {
      ws.close(4001, "Invalid token")
    }
  })

  return wss
}

export function sendToUser(userId: string, event: string, data: Record<string, unknown>) {
  const sockets = userSockets.get(userId)
  if (!sockets) return
  const message = JSON.stringify({ ...data, type: event })
  for (const ws of sockets) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(message)
    }
  }
}

export function broadcast(event: string, data: Record<string, unknown>) {
  const message = JSON.stringify({ ...data, type: event })
  for (const sockets of userSockets.values()) {
    for (const ws of sockets) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(message)
      }
    }
  }
}
