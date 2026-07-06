export interface Product {
  id: string
  slug: string
  name: string
  price: number
  description: string
  image: string
  category: { id: string; name: string } | string | null
  rating: number
  stock: number
}

export interface CartItem extends Product {
  quantity: number
}

export interface Category {
  id: string
  name: string
}

export interface User {
  id: string
  name: string
  email: string
  role: string
  createdAt: string
}

export interface OrderItem {
  id: string
  quantity: number
  price: number
  product: Partial<Product> & { id: string; name: string }
}

export interface Order {
  id: string
  total: number
  status: string
  paymentMethod: string
  paymentProof?: string | null
  deliveryPhoto?: string | null
  promoCode?: string | null
  discount?: number
  createdAt: string
  user?: { id: string; name: string; email: string }
  items: OrderItem[]
  addressName?: string | null
  addressPhone?: string | null
  addressStreet?: string | null
  addressCity?: string | null
  addressProvince?: string | null
  addressPostal?: string | null
}

export interface Promo {
  id: string
  name: string
  code: string
  discount: string
  desc: string
  isActive: boolean
  endDate: string
  products: Array<{ product: Partial<Product> & { id: string; name: string } }>
  productIds?: string[]
}

export interface Address {
  id: string
  label: string
  name: string
  phone: string
  street: string
  city: string
  province: string
  postalCode: string
  isPrimary: boolean
}

export interface Profile {
  id: string
  email: string
  name: string
  phone: string | null
  role: string
  createdAt: string
  totalOrders: number
  completedOrders: number
  totalSpending: number
  wishlistCount: number
}

export interface Notification {
  id: string
  type: string
  title: string
  message: string
  isRead: boolean
  relatedId: string | null
  createdAt: string
}

export interface NotificationSettings {
  id: string
  orderStatus: boolean
  promoDiscount: boolean
  accountUpdate: boolean
  emailNotification: boolean
}

export interface Review {
  id: string
  rating: number
  comment: string | null
  createdAt: string
  user: { name: string }
  orderId?: string
  productId?: string
}

export interface WishlistItem {
  id: string
  productId: string
  createdAt: string
  product: Partial<Product> & { id: string; name: string }
}

export interface DashboardData {
  totalRevenue: number
  totalOrders: number
  totalCustomers: number
  totalProducts: number
  ordersByStatus: Record<string, number>
  lowStockProducts: Array<{ id: string; name: string; stock: number; image: string; price: number }>
  topProducts: Array<{ productId: string; name: string; totalSold: number }>
  recentOrders: Order[]
  avgRating: number
  totalReviews: number
}