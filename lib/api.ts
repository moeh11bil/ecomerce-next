const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api"

interface ApiOptions {
  method?: string
  body?: unknown
  token?: string
}

async function request<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { method = "GET", body, token } = options

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15000)

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal: controller.signal,
  }).catch(err => {
    clearTimeout(timeout)
    throw err
  })

  clearTimeout(timeout)

  if (!res.ok) {
    const errorText = await res.text()
    let err
    try {
      err = JSON.parse(errorText)
    } catch {
      err = { error: `Request failed: ${res.statusText}` }
    }
    throw new Error(err.error || `HTTP ${res.status}`)
  }

  return res.json()
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<{ token: string; user: { id: string; email: string; name: string; role: string } }>("/auth/login", {
        method: "POST",
        body: { email, password },
      }),
    register: (name: string, email: string, password: string) =>
      request<{ token: string; user: { id: string; email: string; name: string; role: string } }>("/auth/register", {
        method: "POST",
        body: { name, email, password },
      }),
    me: (token: string) =>
      request<{ id: string; email: string; name: string; role: string; createdAt: string }>("/auth/me", { token }),
  },
  products: {
    list: (page: number = 1, limit: number = 10, category?: string) => 
      request<{ products: Array<{ id: string; slug: string; name: string; price: number; description: string; image: string; category: string; rating: number; stock: number }>; total: number; page: number; limit: number }>(`/products?page=${page}&limit=${limit}${category ? `&category=${category}` : ''}`),
    get: (slug: string) => request<{ id: string; slug: string; name: string; price: number; description: string; image: string; category: string; rating: number; stock: number }>(`/products/${slug}`),
    update: (id: string, data: { name: string; price: number; description: string; image: string; category: string; rating: number; stock: number }, token?: string) =>
      request(`/products/${id}`, { method: "PUT", body: data, token }),
    create: (data: { name: string; price: number; description: string; image: string; category: string; stock: number }, token?: string) =>
      request("/products", { method: "POST", body: data, token }),
  },
  categories: {
    list: (page: number = 1, limit: number = 10, search: string = "") => 
      request<{ categories: Array<{ id: string; name: string }>; total: number; page: number; limit: number }>(`/categories?page=${page}&limit=${limit}&search=${search}`),
    create: (name: string, token?: string) => request("/categories", { method: "POST", body: { name }, token }),
    update: (id: string, name: string, token?: string) => request(`/categories/${id}`, { method: "PUT", body: { name }, token }),
    delete: (id: string, token?: string) => request(`/categories/${id}`, { method: "DELETE", token }),
  },
  promos: {
    list: () => request<{ promos: Array<{ id: string; name: string; code: string; discount: string; desc: string; isActive: boolean; endDate: string; products: Array<{ product: { id: string; name: string; slug: string; image: string; price: number } }> }> }>("/promos"),
    create: (data: { name: string; code: string; discount: string; desc: string; isActive: boolean; endDate: string; productIds?: string[] }, token?: string) => request("/promos", { method: "POST", body: data, token }),
    update: (id: string, data: { name: string; code: string; discount: string; desc: string; isActive: boolean; endDate: string; productIds?: string[] }, token?: string) => request(`/promos/${id}`, { method: "PUT", body: data, token }),
    delete: (id: string, token?: string) => request(`/promos/${id}`, { method: "DELETE", token }),
    active: () =>
      request<{ promos: Array<{ id: string; name: string; discount: string; productIds: string[] }> }>("/promos/active"),
    validate: (code: string, items: Array<{ productId: string; price: number; quantity: number }>) =>
      request<{ valid: boolean; promo?: { id: string; name: string; code: string; discount: string; productIds: string[] }; discount?: number; error?: string }>("/promos/validate", { method: "POST", body: { code, items } }),
  },
  customers: {
    list: (page: number = 1, limit: number = 10, search: string = "", token?: string) => 
      request<{ users: Array<{ id: string; name: string; email: string; role: string; createdAt: string; totalOrders: number }>; total: number; page: number; limit: number }>(`/customers?page=${page}&limit=${limit}&search=${search}`, { token }),
    delete: (id: string, token?: string) => request<{ message: string }>(`/customers/${id}`, { method: "DELETE", token }),
  },
  settings: {
    get: () => request<{ storeName: string; heroImage: string; contactEmail: string; contactPhone: string; contactAddress: string; socialWebsite: string; socialFacebook: string; socialWhatsapp: string; taxEnabled: boolean; taxRate: number; shippingFlatRate: number; shippingFreeMin: number; bankAccounts: string; qrisImage: string }>("/settings"),
    save: (data: { storeName: string; heroImage: string; contactEmail?: string; contactPhone?: string; contactAddress?: string; socialWebsite?: string; socialFacebook?: string; socialWhatsapp?: string; taxEnabled?: boolean; taxRate?: number; shippingFlatRate?: number; shippingFreeMin?: number; bankAccounts?: string; qrisImage?: string }, token?: string) => request("/settings", { method: "POST", body: data, token }),
  },
  orders: {
    track: (id: string) =>
      request<{
        id: string; status: string; total: number; discount: number;
        promoCode: string | null; paymentMethod: string;
        deliveryPhoto: string | null; paymentProof: string | null; createdAt: string;
        items: Array<{ id: string; quantity: number; price: number; product: { id: string; name: string; slug: string; image: string } }>
      }>(`/orders/track/${id}`),
    create: (items: Array<{ productId: string; quantity: number; price: number }>, paymentMethod: string, token: string, promoCode?: string, paymentProof?: string, address?: { name: string; phone: string; street: string; city: string; province?: string; postalCode: string }, subtotal?: number, shipping?: number, tax?: number) =>
      request<{ id: string }>("/orders", { method: "POST", body: { items, paymentMethod, promoCode, paymentProof, address, subtotal, shipping, tax }, token }),
    list: (token: string, page: number = 1, limit: number = 10) =>
      request<{ orders: Array<{
        id: string; total: number; status: string; paymentMethod: string; paymentProof?: string | null;
        deliveryPhoto?: string | null; promoCode?: string | null; discount?: number; createdAt: string;
        items: Array<{ id: string; quantity: number; price: number; product: { id: string; name: string; slug: string; image: string; price: number } }>
      }>; total: number; page: number; limit: number }>(`/orders?page=${page}&limit=${limit}`, { token }),
    get: (id: string, token: string) => request(`/orders/${id}`, { token }),
    complete: (id: string, token: string) => request<{ message: string }>(`/orders/${id}/complete`, { method: "PATCH", token }),
    cancel: (id: string, token: string) => request<{ message: string }>(`/orders/${id}/cancel`, { method: "PATCH", token }),
    uploadPaymentProof: (id: string, paymentProof: string, token: string) =>
      request(`/orders/${id}/payment-proof`, { method: "PATCH", body: { paymentProof }, token }),
  },
  admin: {
    dashboard: (token: string) =>
      request<{
        totalRevenue: number
        totalOrders: number
        totalCustomers: number
        totalProducts: number
        ordersByStatus: Record<string, number>
        lowStockProducts: Array<{ id: string; name: string; stock: number; image: string; price: number }>
        topProducts: Array<{ productId: string; name: string; totalSold: number }>
        recentOrders: Array<{
          id: string; status: string; total: number; paymentMethod: string; createdAt: string
          user: { id: string; name: string; email: string }
          items: Array<{ id: string; quantity: number; price: number; product: { id: string; name: string; image: string } }>
        }>
        avgRating: number
        totalReviews: number
      }>("/admin/dashboard", { token }),
    orders: {
      list: (page: number = 1, limit: number = 10, search: string = "", status: string = "", token: string) =>
        request<{ orders: Array<{
          id: string; total: number; status: string; createdAt: string;
          paymentMethod: string; addressName?: string; addressPhone?: string; addressStreet?: string; addressCity?: string; addressProvince?: string; addressPostal?: string;
          user: { id: string; name: string; email: string };
          items: Array<{
            id: string; quantity: number; price: number;
            product: { id: string; name: string; slug: string; image: string }
          }>
        }>; total: number; page: number; limit: number }>(
          `/admin/orders?page=${page}&limit=${limit}&search=${search}&status=${status}`, { token }
        ),
      updateStatus: (id: string, status: string, token: string, deliveryPhoto?: string) =>
        request<{ message: string }>(`/admin/orders/${id}/status`, { method: "PATCH", body: deliveryPhoto ? { status, deliveryPhoto } : { status }, token }),
      rejectPayment: (id: string, token: string) =>
        request<{ message: string }>(`/admin/orders/${id}/reject-payment`, { method: "PATCH", token }),
      count: (token: string, status?: string, notStatus?: string) =>
        request<{ count: number }>(`/admin/orders/count${status ? `?status=${status}` : ''}${notStatus ? `${status ? '&' : '?'}notStatus=${notStatus}` : ''}`, { token }),
    },
    users: {
      list: (token: string) =>
        request<{ users: Array<{ id: string; name: string; email: string; role: string; createdAt: string }> }>("/admin/users", { token }),
      updatePassword: (id: string, password: string, token: string) =>
        request<{ message: string }>(`/admin/users/${id}/password`, { method: "PATCH", body: { password }, token }),
      updateRole: (id: string, role: string, token: string) =>
        request<{ message: string }>(`/admin/users/${id}/role`, { method: "PATCH", body: { role }, token }),
    },
  },
  account: {
    profile: {
      get: (token: string) =>
        request<{
          id: string; email: string; name: string; phone: string | null;
          role: string; createdAt: string;
          totalOrders: number; completedOrders: number; totalSpending: number; wishlistCount: number;
        }>("/account/profile", { token }),
      update: (data: { name?: string; phone?: string }, token: string) =>
        request<{ id: string; email: string; name: string; phone: string | null; role: string }>("/account/profile", { method: "PUT", body: data, token }),
    },
    password: (data: { currentPassword: string; newPassword: string }, token: string) =>
      request<{ message: string }>("/account/password", { method: "PUT", body: data, token }),
    addresses: {
      list: (token: string) =>
        request<Array<{ id: string; label: string; name: string; phone: string; street: string; city: string; province: string; postalCode: string; isPrimary: boolean }>>("/account/addresses", { token }),
      create: (data: { label?: string; name: string; phone: string; street: string; city: string; province: string; postalCode: string; isPrimary?: boolean }, token: string) =>
        request<{ id: string; label: string; name: string; phone: string; street: string; city: string; province: string; postalCode: string; isPrimary: boolean }>("/account/addresses", { method: "POST", body: data, token }),
      update: (id: string, data: { label?: string; name?: string; phone?: string; street?: string; city?: string; province?: string; postalCode?: string; isPrimary?: boolean }, token: string) =>
        request<{ id: string; label: string; name: string; phone: string; street: string; city: string; province: string; postalCode: string; isPrimary: boolean }>(`/account/addresses/${id}`, { method: "PUT", body: data, token }),
      delete: (id: string, token: string) =>
        request<{ message: string }>(`/account/addresses/${id}`, { method: "DELETE", token }),
    },
    wishlist: {
      list: (token: string) =>
        request<Array<{ id: string; productId: string; createdAt: string; product: { id: string; slug: string; name: string; price: number; image: string; rating: number } }>>("/account/wishlist", { token }),
      add: (productId: string, token: string) =>
        request<{ id: string; productId: string; createdAt: string; product: { id: string; slug: string; name: string; price: number; image: string; rating: number } }>("/account/wishlist", { method: "POST", body: { productId }, token }),
      remove: (id: string, token: string) =>
        request(`/account/wishlist/${id}`, { method: "DELETE", token }),
    },
    notifications: {
      get: (token: string) =>
        request<{ id: string; orderStatus: boolean; promoDiscount: boolean; accountUpdate: boolean; emailNotification: boolean }>("/account/notifications", { token }),
      update: (data: { orderStatus?: boolean; promoDiscount?: boolean; accountUpdate?: boolean; emailNotification?: boolean }, token: string) =>
        request<{ id: string; orderStatus: boolean; promoDiscount: boolean; accountUpdate: boolean; emailNotification: boolean }>("/account/notifications", { method: "PUT", body: data, token }),
      history: (token: string) =>
        request<Array<{ id: string; type: string; title: string; message: string; isRead: boolean; relatedId: string | null; createdAt: string }>>("/account/notifications/history", { token }),
      unreadCount: (token: string) =>
        request<{ count: number }>("/account/notifications/unread-count", { token }),
      markRead: (id: string, token: string) =>
        request<{ message: string }>(`/account/notifications/${id}/read`, { method: "PATCH", token }),
    },
  },
  reviews: {
    byProduct: (productId: string) =>
      request<Array<{ id: string; rating: number; comment: string | null; createdAt: string; user: { name: string } }>>(`/reviews/product/${productId}`),
    list: (token: string) =>
      request<Array<{ orderId: string; productId: string; rating: number; comment: string | null; createdAt: string }>>("/reviews", { token }),
    create: (data: { orderId: string; productId: string; rating: number; comment?: string }, token: string) =>
      request<{ id: string; rating: number; comment: string | null }>("/reviews", { method: "POST", body: data, token }),
  },
  notifications: {
    list: (token: string) =>
      request<Array<{ id: string; type: string; title: string; message: string; isRead: boolean; relatedId: string | null; createdAt: string }>>("/notifications", { token }),
    markRead: (id: string, token: string) =>
      request<{ message: string }>(`/notifications/${id}/read`, { method: "PATCH", token }),
    delete: (id: string, token: string) =>
      request<{ message: string }>(`/notifications/${id}`, { method: "DELETE", token }),
  },
  upload: (file: File, token?: string) => {
    const formData = new FormData()
    formData.append("image", file)
    const headers: Record<string, string> = {}
    if (token) headers["Authorization"] = `Bearer ${token}`
    return fetch(`${API_URL}/upload`, { method: "POST", headers, body: formData }).then(async res => {
      if (!res.ok) throw new Error("Gagal upload gambar")
      const data = await res.json()
      return data.url as string
    })
  },
}

