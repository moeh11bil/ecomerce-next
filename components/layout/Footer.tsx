"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Globe, MessageCircle, Mail, MapPin, Phone } from "lucide-react"
import { useState, useEffect, useCallback } from "react"
import { api } from "@/lib/api"

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
    </svg>
  )
}

export default function Footer() {
  const pathname = usePathname()
  const [storeName, setStoreName] = useState("MyShop")
  const [contactEmail, setContactEmail] = useState("support@myshop.id")
  const [contactPhone, setContactPhone] = useState("+62 812 3456 7890")
  const [contactAddress, setContactAddress] = useState("Jakarta, Indonesia")
  const [socialWebsite, setSocialWebsite] = useState("")
  const [socialFacebook, setSocialFacebook] = useState("")
  const [socialWhatsapp, setSocialWhatsapp] = useState("")

  const fetchSettings = useCallback(() => {
    api.settings.get().then(s => {
      setStoreName(s.storeName)
      setContactEmail(s.contactEmail)
      setContactPhone(s.contactPhone)
      setContactAddress(s.contactAddress)
      setSocialWebsite(s.socialWebsite)
      setSocialFacebook(s.socialFacebook)
      setSocialWhatsapp(s.socialWhatsapp)
    }).catch(() => {})
  }, [])

  useEffect(() => { fetchSettings() }, [fetchSettings, pathname])

  return (
    <footer className="bg-gray-900 text-gray-300 mt-auto w-full">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-3 md:grid-cols-4 gap-6 md:gap-8">
          {/* Brand — full width on mobile */}
          <div className="col-span-3 md:col-span-1">
            <h3 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent mb-4">
              {storeName}
            </h3>
            <p className="text-sm text-gray-400 mb-4">
              Platform belanja online terpercaya dengan pengalaman berbelanja modern dan aman.
            </p>
            <div className="flex gap-3">
              {socialWebsite && (
                <a href={socialWebsite} target="_blank" rel="noopener noreferrer" className="p-2 bg-gray-800 rounded-full hover:bg-gray-700 transition">
                  <Globe className="w-4 h-4" />
                </a>
              )}
              {socialFacebook && (
                <a href={socialFacebook} target="_blank" rel="noopener noreferrer" className="p-2 bg-gray-800 rounded-full hover:bg-gray-700 transition">
                  <FacebookIcon className="w-4 h-4" />
                </a>
              )}
              {socialWhatsapp && (
                <a href={socialWhatsapp} target="_blank" rel="noopener noreferrer" className="p-2 bg-gray-800 rounded-full hover:bg-gray-700 transition">
                  <MessageCircle className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="text-white font-semibold mb-3 md:mb-4 text-xs md:text-sm">Navigasi</h3>
            <ul className="space-y-1 md:space-y-2 text-[10px] md:text-sm">
              <li><Link href="/products" className="hover:text-white transition">Semua Produk</Link></li>
              <li><Link href="/promo" className="hover:text-white transition">Promo & Diskon</Link></li>
              <li><Link href="/cart" className="hover:text-white transition">Keranjang</Link></li>
              <li><Link href="/track-order" className="hover:text-white transition">Lacak Pesanan</Link></li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="text-white font-semibold mb-3 md:mb-4 text-xs md:text-sm">Bantuan</h3>
            <ul className="space-y-1 md:space-y-2 text-[10px] md:text-sm">
              <li><Link href="/faq" className="hover:text-white transition">FAQ</Link></li>
              <li><Link href="/returns" className="hover:text-white transition">Kebijakan Retur</Link></li>
              <li><Link href="/shipping" className="hover:text-white transition">Info Pengiriman</Link></li>
              <li><Link href="/privacy" className="hover:text-white transition">Privasi</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-white font-semibold mb-3 md:mb-4 text-xs md:text-sm">Kontak</h3>
            <ul className="space-y-1 md:space-y-3 text-[10px] md:text-sm">
              <li className="flex items-center gap-1 md:gap-2">
                <Mail className="w-3 h-3 md:w-4 md:h-4 text-gray-400 shrink-0" />
                <span className="truncate">{contactEmail}</span>
              </li>
              <li className="flex items-center gap-1 md:gap-2">
                <Phone className="w-3 h-3 md:w-4 md:h-4 text-gray-400 shrink-0" />
                <span>{contactPhone}</span>
              </li>
              <li className="flex items-center gap-1 md:gap-2">
                <MapPin className="w-3 h-3 md:w-4 md:h-4 text-gray-400 shrink-0" />
                <span>{contactAddress}</span>
              </li>
            </ul>
          </div>
        </div>
        
        <div className="mt-10 pt-6 border-t border-gray-800 flex flex-col md:flex-row justify-between items-center text-xs text-gray-500">
          <p>© {new Date().getFullYear()} {storeName}. All rights reserved.</p>
          <div className="flex gap-6 mt-3 md:mt-0">
            <Link href="/terms" className="hover:text-gray-300">Syarat & Ketentuan</Link>
            <Link href="/privacy" className="hover:text-gray-300">Kebijakan Privasi</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
