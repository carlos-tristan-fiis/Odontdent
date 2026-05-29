import nodemailer from "nodemailer";
// ...existing code...

const user = process.env.SMTP_USER || process.env.MAIL_USERNAME;
const pass = process.env.SMTP_PASS || process.env.MAIL_PASSWORD;

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT || 465),
  secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : true,
  auth: { user, pass },
  tls: { rejectUnauthorized: false },
});

// verificar conexión (opcional, ayuda en logs)
transporter.verify()
  .then(() => console.log("✅ SMTP listo"))
  .catch((err) => console.error("❌ Error SMTP:", err.message || err));

export const enviarCorreoRecordatorio = async (email, mensaje, subject = "Recordatorio de cita") => {
  try {
    const info = await transporter.sendMail({
      from: process.env.FROM_EMAIL || `Clínica Dental <${user}>`,
      to: email,
      subject,
      html: mensaje,
    });
    return { success: true, info };
  } catch (error) {
    console.error("Error enviando email:", error.message || error);
    return { success: false, error: error.message || String(error) };
  }
};