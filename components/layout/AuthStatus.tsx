import { verifyToken } from '@/lib/auth'
import { cookies } from 'next/headers'
import { User } from 'lucide-react'
import Link from 'next/link'

export default async function AuthStatus() {
  const token = (await cookies()).get('session')?.value
  const session: { userId: string; email: string; role?: string } | null = token ? verifyToken(token) : null

  if (!session) {
    return (
      <Link
        href="/login"
        className="p-2 hover:bg-gray-100 rounded-full transition"
      >
        <User className="h-5 w-5 text-gray-600" />
      </Link>
    )
  }

  const showAccount = session.role === 'user' || session.role === 'pedagang'
  const showDashboard = session.role === 'admin' || session.role === 'pedagang'

  const result = (
    <div className="flex items-center gap-3">
      {showAccount && (
        <Link href="/account" className="p-2 hover:bg-gray-100 rounded-full transition">
          <User className="h-5 w-5 text-blue-600" />
        </Link>
      )}
      {showDashboard && (
        <Link href="/admin" className="text-xs font-medium text-blue-600 hover:underline">
          Dashboard
        </Link>
      )}
    </div>
  )
  return result
}
