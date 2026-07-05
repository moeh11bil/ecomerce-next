'use client'
import { useActionState } from 'react'
import { registerAction } from '@/actions/auth'
import { Button } from '@/components/ui/Button'
import { useFormStatus } from 'react-dom'
import Link from 'next/link'
import { User, Mail, Lock, Eye, EyeOff, Sparkles, AlertCircle, CheckCircle } from 'lucide-react'
import { useState } from 'react'

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" isLoading={pending} className="w-full py-6 text-base rounded-2xl">
      {pending ? "Memproses..." : label}
    </Button>
  )
}

export default function RegisterPage() {
  const [state, formAction] = useActionState(registerAction, { error: '', success: false })
  const [showPassword, setShowPassword] = useState(false)
  const [password, setPassword] = useState('')

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-600 rounded-3xl shadow-lg mb-6">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Daftar Akun Baru</h1>
          <p className="text-gray-500 mt-2">Buat akun untuk mulai berbelanja di EleganShop</p>
        </div>

        <div className="bg-white rounded-3xl shadow-xl p-8 border border-gray-100">
          {state?.error && (
            <div className="mb-6 p-4 bg-red-50 text-red-600 text-sm rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4" /> {state.error}
            </div>
          )}
          {state?.success && (
            <div className="mb-6 p-4 bg-emerald-50 text-emerald-600 text-sm rounded-xl flex items-center gap-2">
              <CheckCircle className="w-4 h-4" /> Pendaftaran berhasil!
            </div>
          )}

          <form action={formAction} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Nama Lengkap</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input name="name" type="text" required placeholder="John Doe" 
                       className="w-full pl-12 pr-4 py-4 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input name="email" type="email" required placeholder="email@contoh.com" 
                       className="w-full pl-12 pr-4 py-4 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input name="password" type={showPassword ? "text" : "password"} required placeholder="••••••••" 
                       value={password} onChange={(e) => setPassword(e.target.value)}
                       className="w-full pl-12 pr-12 py-4 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <SubmitButton label="Daftar Sekarang" />
          </form>

          <p className="mt-8 text-center text-sm text-gray-500">
            Sudah punya akun? <Link href="/login" className="font-bold text-emerald-600 hover:underline">Masuk Sekarang</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
