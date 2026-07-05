"use client"

import { useEffect } from "react"
import { getSession } from "@/actions/session"
import { setWsToken } from "@/lib/websocket"

export default function WebSocketInit() {
  useEffect(() => {
    getSession().then(session => {
      setWsToken(session?.token || null)
    })
  }, [])

  return null
}
