import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export async function sendOTPEmail(email: string, otp: string): Promise<void> {
  const mailOptions = {
    from: `"SIPEDA-SISWA SMKN 12 Malang" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Kode OTP Verifikasi - SIPEDA-SISWA',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h2 style="color: #1e293b; margin: 0;">SIPEDA-SISWA</h2>
          <p style="color: #64748b; margin: 5px 0;">SMKN 12 Malang</p>
        </div>
        
        <div style="background: #f8fafc; border-radius: 12px; padding: 30px; text-align: center;">
          <h3 style="color: #1e293b; margin-bottom: 10px;">Kode Verifikasi OTP</h3>
          <p style="color: #64748b; margin-bottom: 20px;">
            Gunakan kode berikut untuk menyelesaikan pendaftaran Anda:
          </p>
          
          <div style="background: #1e293b; color: white; font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 15px 30px; border-radius: 8px; display: inline-block;">
            ${otp}
          </div>
          
          <p style="color: #94a3b8; margin-top: 20px; font-size: 14px;">
            Kode ini berlaku selama 5 menit. Jangan bagikan kode ini kepada siapapun.
          </p>
        </div>
        
        <p style="color: #94a3b8; font-size: 12px; text-align: center; margin-top: 20px;">
          Email ini dikirim secara otomatis oleh sistem SIPEDA-SISWA SMKN 12 Malang.
        </p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
}

export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}
