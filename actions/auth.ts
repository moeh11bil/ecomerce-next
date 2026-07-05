'use server'
import { z } from 'zod'
import { redirect } from 'next/navigation'
import { setSessionCookie, removeSessionCookie } from '@/lib/auth'
import { api } from '@/lib/api'

const loginSchema = z.object({ email: z.string().email(), password: z.string().min(6) })
const registerSchema = z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(6) })

type AuthState = { error: string; success: boolean }

function redirectByRole(role: string) {
  if (role === 'admin' || role === 'pedagang') redirect('/admin')
  else redirect('/account')
}

export async function loginAction(prevState: AuthState, formData: FormData) {
  const validated = loginSchema.safeParse(Object.fromEntries(formData))
  if (!validated.success) return { error: 'Format tidak valid', success: false }
  const { email, password } = validated.data

  try {
    const result = await api.auth.login(email, password)
    await setSessionCookie(result.token)
    redirectByRole(result.user.role)
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Login gagal', success: false }
  }
}

export async function registerAction(prevState: AuthState | undefined, formData: FormData) {
  const validated = registerSchema.safeParse(Object.fromEntries(formData))
  if (!validated.success) return { error: 'Format tidak valid', success: false }
  const { name, email, password } = validated.data

  try {
    const result = await api.auth.register(name, email, password)
    await setSessionCookie(result.token)
    redirectByRole(result.user.role)
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Register gagal', success: false }
  }
}

export async function logoutAction() {
  await removeSessionCookie()
  redirect('/')
}

export async function clearSessionAction() {
  await removeSessionCookie()
}

export async function setSessionAction(token: string, role?: string) {
  await setSessionCookie(token)
  if (role) redirectByRole(role)
  else redirect('/account')
}
