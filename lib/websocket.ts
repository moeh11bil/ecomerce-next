"use client"

type MessageHandler = (data: Record<string, unknown>) => void

const handlers = new Map<string, Set<MessageHandler>>()
let ws: WebSocket | null = null
let reconnectTimer: ReturnType<typeof setTimeout> | null = null
let currentToken: string | null = null

function connect() {
  if (!currentToken || ws?.readyState === WebSocket.OPEN || ws?.readyState === WebSocket.CONNECTING) return

  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:"
  const wsHost = process.env.NEXT_PUBLIC_WS_HOST || "localhost:4000"
  const url = `${protocol}//${wsHost}/ws?token=${currentToken}`

  ws = new WebSocket(url)

  ws.onopen = () => {
    console.log("[WS] Connected")
  }

  ws.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data)
      const type = msg.type as string
      const typeHandlers = handlers.get(type)
      if (typeHandlers) {
        for (const handler of typeHandlers) {
          handler(msg)
        }
      }
    } catch { /* ignore parse errors */ }
  }

  ws.onclose = () => {
    ws = null
    reconnectTimer = setTimeout(connect, 3000)
  }

  ws.onerror = () => {
    ws?.close()
  }
}

function disconnect() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer)
    reconnectTimer = null
  }
  currentToken = null
  if (ws) {
    ws.close()
    ws = null
  }
}

export function setWsToken(token: string | null) {
  if (token === currentToken) return
  disconnect()
  if (token) {
    currentToken = token
    connect()
  }
}

export function onWsEvent(type: string, handler: MessageHandler) {
  if (!handlers.has(type)) handlers.set(type, new Set())
  handlers.get(type)!.add(handler)
  return () => {
    handlers.get(type)?.delete(handler)
  }
}

export function sendWsMessage(type: string, data: Record<string, unknown> = {}) {
  if (ws?.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type, ...data }))
  }
}
