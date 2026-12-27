import nodemailer from 'nodemailer';

const port = Number(process.env.SMTP_PORT || 587);

export const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port,
  secure: process.env.SMTP_SECURE === 'true' || port === 465,
  auth: process.env.SMTP_USER && process.env.SMTP_PASS
    ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS.replace(/\s+/g, '') }
    : undefined,
});

export function getSenderAddress() {
  const sender = process.env.SMTP_FROM?.trim() || process.env.SMTP_USER?.trim();
  return sender?.match(/<([^>]+)>/)?.[1] || sender;
}

export function assertMailConfiguration() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS || !getSenderAddress()) {
    throw new Error('Email service is not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASS, and optionally SMTP_FROM.');
  }
}
