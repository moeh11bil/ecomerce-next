"use client"
import { useState, useEffect } from "react"
import { Tag, Copy, Sparkles } from "lucide-react"
import toast from "react-hot-toast"
import { api } from "@/lib/api"
import { Promo } from "@/lib/types"

export default function PromoPage() {
  const [promos, setPromos] = useState<Promo[]>([])
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 })

  useEffect(() => {
    api.promos.list().then(data => {
      setPromos(data.promos)
      
      if (data.promos.length > 0) {
        const latestEndDate = new Date(Math.max(...data.promos.map((p) => new Date(p.endDate).getTime())))
        
        const timer = setInterval(() => {
          const now = new Date().getTime()
          const distance = latestEndDate.getTime() - now

          if (distance < 0) {
            clearInterval(timer)
            return
          }

          setTimeLeft({
            days: Math.floor(distance / (1000 * 60 * 60 * 24)),
            hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
            minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
            seconds: Math.floor((distance % (1000 * 60)) / 1000),
          })
        }, 1000)
        return () => clearInterval(timer)
      }
    })
  }, [])

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code)
    toast.success(`Kode ${code} berhasil disalin!`)
  }

  const Countdown = ({ endDate }: { endDate: string }) => {
    const [timeLeft, setTimeLeft] = useState("")
    useEffect(() => {
      const interval = setInterval(() => {
        const now = new Date().getTime()
        const target = new Date(endDate).getTime()
        const diff = target - now
        if (diff <= 0) { setTimeLeft("Berakhir"); clearInterval(interval); return }
        const d = Math.floor(diff / (1000 * 60 * 60 * 24))
        const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
        setTimeLeft(`${d}d ${h}h ${m}m`)
      }, 1000)
      return () => clearInterval(interval)
    }, [endDate])
    return <span className="text-xs font-bold text-red-500 bg-red-50 px-2 py-1 rounded">{timeLeft}</span>
  }

  return (
    <div className="antialiased min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 font-sans p-4 md:p-8">
      <section className="relative overflow-hidden pt-8 pb-16 rounded-3xl" style={{ backgroundImage: 'radial-gradient(circle at 10% 20%, rgba(216, 180, 254, 0.1) 0%, rgba(165, 180, 252, 0.05) 90%)' }}>
        <div className="max-w-7xl mx-auto px-5 md:px-10 text-center">
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6 bg-gradient-to-r from-gray-900 via-indigo-800 to-gray-900 bg-clip-text text-transparent">
             <span className="">Big Sale</span> 
             <div className="w-20 h-0.5 bg-gradient-to-r from-indigo-600 to-purple-600 mx-auto mt-3 rounded-full"></div>
          </h1>
          <p className="text-gray-500 text-lg mb-10 max-w-xl mx-auto">
            Nikmati diskon spesial, cashback, dan gratis ongkir untuk semua produk premium pilihan.
          </p>
          
          <div className="flex justify-center gap-4 md:gap-6 mb-12">
            {[ { v: timeLeft.days, l: 'Hari' }, { v: timeLeft.hours, l: 'Jam' }, { v: timeLeft.minutes, l: 'Menit' }, { v: timeLeft.seconds, l: 'Detik' } ].map(t => (
              <div key={t.l} className="bg-white/80 backdrop-blur-md rounded-2xl w-20 h-20 md:w-28 md:h-28 flex flex-col items-center justify-center shadow-lg border">
                <span className="text-2xl md:text-4xl font-black text-indigo-800">{t.v.toString().padStart(2, '0')}</span>
                <span className="text-xs uppercase tracking-wider text-gray-500">{t.l}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto py-16">
        <h2 className="text-3xl font-bold text-gray-800 mb-10 text-center">Katalog Promo</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {promos.map((promo) => (
            <div key={promo.id} className={`bg-white/80 p-6 rounded-3xl border border-white/50 shadow-sm transition-all duration-300 ${!promo.isActive ? 'opacity-60 grayscale' : 'hover:shadow-xl hover:-translate-y-2'}`}>
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center">
                  <Tag className="w-6 h-6 text-indigo-600" />
                </div>
                {promo.isActive && <Countdown endDate={promo.endDate} />}
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">{promo.name}</h3>
              <p className="text-gray-500 text-sm mb-6">{promo.desc}</p>
              <div className="flex items-center justify-between bg-gray-50 p-4 rounded-2xl">
                <span className="text-2xl font-black text-indigo-600">{promo.discount}</span>
                {promo.products?.length ? (
                  <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 bg-emerald-50 px-3 py-2 rounded-xl">
                    <Sparkles className="w-3.5 h-3.5" /> Otomatis di produk
                  </span>
                ) : (
                  <button 
                    onClick={() => promo.isActive && copyCode(promo.code)}
                    className={`flex items-center gap-2 bg-white px-3 py-2 rounded-xl border font-mono text-sm font-semibold ${promo.isActive ? 'hover:bg-gray-100 cursor-pointer' : 'cursor-not-allowed opacity-50'}`}
                  >
                    {promo.code} <Copy className="w-4 h-4 text-gray-400" />
                  </button>
                )}
              </div>
              {!promo.isActive && <p className="text-center text-xs text-red-500 mt-4 font-medium italic">Promo Tidak Aktif</p>}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
