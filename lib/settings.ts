const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api"

export async function getSettings() {
  try {
    const res = await fetch(`${API_URL}/settings`)
    if (!res.ok) return { storeName: "MyShop", heroImage: "" }
    return await res.json()
  } catch {
    return { storeName: "MyShop", heroImage: "" }
  }
}
