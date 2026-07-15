import nodemailer from "nodemailer";
import { requireEnv, smtpConfigured } from "./env";

export type MailPayload = {
  to: string[];
  subject: string;
  text: string;
};

export function createTransporter() {
  if (!smtpConfigured()) throw new Error("SMTP is not configured");

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: requireEnv("SMTP_USER"),
      pass: requireEnv("SMTP_APP_PASSWORD")
    }
  });
}

export async function sendMail(payload: MailPayload) {
  const transporter = createTransporter();
  return transporter.sendMail({
    from: process.env.SMTP_FROM || requireEnv("SMTP_USER"),
    to: payload.to,
    subject: payload.subject,
    text: payload.text
  });
}
