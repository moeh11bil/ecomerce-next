import nodemailer from "nodemailer"

const FROM_NAME = process.env.SMTP_FROM_NAME || "MyShop"
const FROM_EMAIL = process.env.SMTP_FROM_EMAIL || "noreply@myshop.com"
const BREVO_API_KEY = process.env.BREVO_API_KEY

let etherealAccount: { user: string; pass: string; smtp: { host: string; port: number; secure: boolean } } | null = null
let etherealTransporter: nodemailer.Transporter | null = null

async function getEtherealTransporter() {
  if (!etherealTransporter) {
    etherealAccount = await nodemailer.createTestAccount()
    etherealTransporter = nodemailer.createTransport({
      host: etherealAccount.smtp.host,
      port: etherealAccount.smtp.port,
      secure: etherealAccount.smtp.secure,
      auth: { user: etherealAccount.user, pass: etherealAccount.pass },
    })
    console.log(`[Email] Using Ethereal: ${etherealAccount.user}`)
  }
  return etherealTransporter
}

interface SendEmailOptions {
  to: string
  subject: string
  html: string
}

export async function sendEmail({ to, subject, html }: SendEmailOptions): Promise<boolean> {
  // Try Brevo API first
  if (BREVO_API_KEY) {
    try {
      const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "accept": "application/json",
          "content-type": "application/json",
          "api-key": BREVO_API_KEY,
        },
        body: JSON.stringify({
          sender: { name: FROM_NAME, email: FROM_EMAIL },
          to: [{ email: to }],
          subject,
          htmlContent: html,
        }),
      })

      if (response.ok) {
        console.log(`[Email] Sent to ${to}: ${subject}`)
        return true
      }

      const err = await response.json() as { message?: string }
      console.error(`[Email] Brevo API failed:`, err.message || response.statusText)
    } catch (error) {
      console.error(`[Email] Brevo API error:`, error)
    }
  }

  // Fallback: Ethereal (development only - email not actually delivered)
  try {
    const transporter = await getEtherealTransporter()
    const info = await transporter.sendMail({
      from: `"${FROM_NAME}" <${FROM_EMAIL}>`,
      to,
      subject,
      html,
    })
    const previewUrl = nodemailer.getTestMessageUrl(info)
    console.log(`[Email] Sent to ${to}: ${subject}`)
    console.log(`[Email] Preview: ${previewUrl}`)
    return true
  } catch (error) {
    console.error(`[Email] Failed to send to ${to}:`, error)
    return false
  }
}

export function otpEmailTemplate(otp: string, storeName: string): { subject: string; html: string } {
  return {
    subject: `Kode OTP Login - ${storeName}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="margin:0;padding:0;background:#f5f5f5;font-family:Arial,sans-serif;">
        <div style="max-width:480px;margin:40px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <div style="background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:32px;text-align:center;">
            <h1 style="color:#fff;margin:0;font-size:24px;">${storeName}</h1>
          </div>
          <div style="padding:32px;text-align:center;">
            <h2 style="color:#333;margin:0 0 16px;">Kode Verifikasi</h2>
            <p style="color:#666;margin:0 0 24px;">Gunakan kode berikut untuk login ke akun Anda:</p>
            <div style="background:#f8f9fa;border:2px dashed #4f46e5;border-radius:12px;padding:20px;margin:0 0 24px;">
              <span style="font-size:32px;font-weight:bold;color:#4f46e5;letter-spacing:8px;">${otp}</span>
            </div>
            <p style="color:#999;font-size:13px;margin:0;">Kode ini berlaku selama 10 menit. Jangan bagikan kode ini kepada siapapun.</p>
          </div>
          <div style="background:#f8f9fa;padding:16px;text-align:center;">
            <p style="color:#999;font-size:12px;margin:0;">Email ini dikirim otomatis oleh ${storeName}. Jika Anda tidak melakukan permintaan ini, abaikan email ini.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  }
}

export function passwordChangedEmailTemplate(storeName: string): { subject: string; html: string } {
  return {
    subject: `Password Berubah - ${storeName}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="margin:0;padding:0;background:#f5f5f5;font-family:Arial,sans-serif;">
        <div style="max-width:480px;margin:40px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <div style="background:linear-gradient(135deg,#dc2626,#ef4444);padding:32px;text-align:center;">
            <h1 style="color:#fff;margin:0;font-size:24px;">${storeName}</h1>
          </div>
          <div style="padding:32px;text-align:center;">
            <h2 style="color:#333;margin:0 0 16px;">Password Berubah</h2>
            <p style="color:#666;margin:0 0 24px;">Password akun Anda baru saja diubah. Jika ini bukan Anda, segera hubungi kami.</p>
          </div>
          <div style="background:#f8f9fa;padding:16px;text-align:center;">
            <p style="color:#999;font-size:12px;margin:0;">Email ini dikirim otomatis oleh ${storeName}.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  }
}

export function orderStatusEmailTemplate(
  orderId: string,
  status: string,
  storeName: string
): { subject: string; html: string } {
  const statusLabels: Record<string, string> = {
    pending: "Menunggu Pembayaran",
    menunggu_konfirmasi: "Menunggu Konfirmasi",
    diproses: "Sedang Diproses",
    dikirim: "Sedang Dikirim",
    selesai: "Selesai",
    dibatalkan: "Dibatalkan",
  }

  return {
    subject: `Status Pesanan #${orderId.slice(0, 8)} - ${storeName}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="margin:0;padding:0;background:#f5f5f5;font-family:Arial,sans-serif;">
        <div style="max-width:480px;margin:40px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <div style="background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:32px;text-align:center;">
            <h1 style="color:#fff;margin:0;font-size:24px;">${storeName}</h1>
          </div>
          <div style="padding:32px;text-align:center;">
            <h2 style="color:#333;margin:0 0 16px;">Pesanan Diperbarui</h2>
            <p style="color:#666;margin:0 0 8px;">Pesanan <strong>#${orderId.slice(0, 8)}</strong></p>
            <div style="background:#f0f0ff;border-radius:8px;padding:12px;margin:16px 0;">
              <p style="color:#4f46e5;font-weight:bold;margin:0;font-size:16px;">${statusLabels[status] || status}</p>
            </div>
          </div>
          <div style="background:#f8f9fa;padding:16px;text-align:center;">
            <p style="color:#999;font-size:12px;margin:0;">Email ini dikirim otomatis oleh ${storeName}.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  }
}
