import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret'

export function middleware(request: NextRequest) {
  const session = request.cookies.get('session')?.value
  const { pathname } = request.nextUrl

  const authPaths = ['/checkout', '/account']
  const adminPaths = ['/admin']

  const needsAuth = authPaths.some(p => pathname.startsWith(p))
  const needsAdmin = adminPaths.some(p => pathname.startsWith(p))

  if (!needsAuth && !needsAdmin) {
    return NextResponse.next()
  }

  if (!session) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  try {
    const payload = jwt.verify(session, JWT_SECRET) as { userId: string; email: string; role: string }

    if (needsAdmin && payload.role !== 'admin') {
      return NextResponse.redirect(new URL('/', request.url))
    }

    if ((pathname.startsWith('/checkout') || pathname.startsWith('/account')) && payload.role === 'admin') {
      return NextResponse.redirect(new URL('/admin', request.url))
    }

    return NextResponse.next()
  } catch {
    return NextResponse.redirect(new URL('/login', request.url))
  }
}

export const config = {
  matcher: ['/checkout/:path*', '/account/:path*', '/admin/:path*'],
}
