import prisma from "./prisma"

const CLEANUP_INTERVAL = 60 * 60 * 1000 // 1 jam

export function startCleanup() {
  const run = async () => {
    try {
      const notifCutoff = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
      const deleted = await prisma.notification.deleteMany({
        where: { createdAt: { lt: notifCutoff } },
      })
      if (deleted.count > 0) {
        console.log(`[Cleanup] Deleted ${deleted.count} notifications older than 2 days`)
      }

      const orderCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000)
      const expired = await prisma.order.updateMany({
        where: { status: "pending", createdAt: { lt: orderCutoff } },
        data: { status: "dibatalkan" },
      })
      if (expired.count > 0) {
        console.log(`[Cleanup] Auto-cancelled ${expired.count} pending orders older than 24h`)
      }
    } catch (e) {
      console.error("[Cleanup] Error:", e)
    }
  }

  run()
  setInterval(run, CLEANUP_INTERVAL)
}
