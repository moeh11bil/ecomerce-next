'use client'
import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/Button'
import { Mail, ShieldCheck, Sparkles, AlertCircle, Lock, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import { api } from '@/lib/api'
import Link from 'next/link'
import { setSessionAction } from '@/actions/auth'
import { setWsToken } from '@/lib/websocket'

const OTP_API = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/otp`

type LoginMode = 'password' | 'otp'

export default function LoginPage() {
  const [mode, setMode] = useState<LoginMode>('password')
  const [step, setStep] = useState<'email' | 'otp'>('email')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [storeName, setStoreName] = useState("Loading...")

  useEffect(() => {
    api.settings.get()
      .then(s => setStoreName(s.storeName))
      .catch(() => setStoreName("MyShop"))
  }, [])

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const result = await api.auth.login(email, password)
      await setSessionAction(result.token, result.user.role)
      setWsToken(result.token)
      toast.success("Login berhasil!")
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login gagal")
    } finally {
      setLoading(false)
    }
  }

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await fetch(`${OTP_API}/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      })
      setStep('otp')
      toast.success("OTP telah dikirim ke console backend!")
    } catch {
      setError("Gagal mengirim OTP")
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`${OTP_API}/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      await setSessionAction(data.token, data.user?.role)
      setWsToken(data.token)
      toast.success("Login berhasil!")
    } catch (e) {
      setError(e instanceof Error ? e.message : "OTP salah")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-600 rounded-3xl shadow-lg mb-6">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">
            Masuk ke {storeName}
          </h1>
          <p className="text-gray-500 mt-2">
            {mode === 'password'
              ? 'Masukkan email dan password'
              : step === 'email'
                ? 'Masukkan email untuk lanjut'
                : `Masukkan 6 digit kode yang dikirim ke ${email}`
            }
          </p>
        </div>

        <div className="bg-white rounded-3xl shadow-xl p-8 border border-gray-100">
          {/* Tab Pilihan Login */}
          <div className="flex mb-8 bg-gray-100 rounded-2xl p-1">
            <button
              onClick={() => { setMode('password'); setError('') }}
              className={`flex-1 py-3 text-sm font-semibold rounded-xl transition ${
                mode === 'password' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500'
              }`}
            >
              Password
            </button>
            <button
              onClick={() => { setMode('otp'); setStep('email'); setError(''); setOtp('') }}
              className={`flex-1 py-3 text-sm font-semibold rounded-xl transition ${
                mode === 'otp' && step === 'email' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500'
              }`}
            >
              OTP
            </button>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 text-red-600 text-sm rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4" /> {error}
            </div>
          )}

          {mode === 'password' ? (
            <form onSubmit={handlePasswordLogin} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input type="email" required placeholder="email@contoh.com" value={email}
                         onChange={e => setEmail(e.target.value)}
                         className="w-full pl-12 pr-4 py-4 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input type={showPassword ? "text" : "password"} required placeholder="••••••••" value={password}
                         onChange={e => setPassword(e.target.value)}
                         className="w-full pl-12 pr-12 py-4 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
              <Button type="submit" isLoading={loading} className="w-full py-6 text-base rounded-2xl">
                Masuk
              </Button>
            </form>
          ) : mode === 'otp' && step === 'email' ? (
            <form onSubmit={handleRequestOtp} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input type="email" required placeholder="email@contoh.com" value={email}
                         onChange={e => setEmail(e.target.value)}
                         className="w-full pl-12 pr-4 py-4 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition" />
                </div>
              </div>
              <Button type="submit" isLoading={loading} className="w-full py-6 text-base rounded-2xl">Lanjut</Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Kode OTP</label>
                <div className="relative">
                  <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input type="text" maxLength={6} required placeholder="000000" value={otp}
                         onChange={e => setOtp(e.target.value)}
                         className="w-full pl-12 pr-4 py-4 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none text-center text-2xl tracking-widest transition" />
                </div>
              </div>
              <Button type="submit" isLoading={loading} className="w-full py-6 text-base rounded-2xl">Verifikasi & Masuk</Button>
              <button type="button" onClick={() => { setStep('email'); setError('') }}
                      className="w-full text-sm text-gray-500 hover:text-indigo-600">Ganti Email</button>
            </form>
          )}

          <p className="mt-8 text-center text-sm text-gray-500">
            Belum punya akun?{' '}
            <Link href="/register" className="font-bold text-indigo-600 hover:underline">Daftar Sekarang</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
