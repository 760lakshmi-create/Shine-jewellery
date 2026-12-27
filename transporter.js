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
  if (process.env.SENDGRID_API_KEY?.trim()) return process.env.SENDGRID_FROM_EMAIL?.trim();
  const sender = process.env.SMTP_FROM?.trim() || process.env.SMTP_USER?.trim();
  return sender?.match(/<([^>]+)>/)?.[1] || sender;
}

export function assertMailConfiguration() {
  if (process.env.SENDGRID_API_KEY?.trim()) {
    if (!process.env.SENDGRID_FROM_EMAIL?.trim()) {
      throw new Error('SendGrid is enabled. Set SENDGRID_FROM_EMAIL to a verified sender address.');
    }
    return;
  }
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS || !getSenderAddress()) {
    throw new Error('Email service is not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASS, and optionally SMTP_FROM.');
  }
}

export async function sendEmail({ to, subject, html, from }) {
  const apiKey = process.env.SENDGRID_API_KEY?.trim();
  if (!apiKey) return transporter.sendMail({ to, subject, html, from });

  const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: to }] }],
      from: { email: process.env.SENDGRID_FROM_EMAIL.trim() },
      subject,
      content: [{ type: 'text/html', value: html }],
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(`SendGrid rejected the email request (HTTP ${response.status}).`);
  }
  return {
    accepted: [to],
    rejected: [],
    messageId: response.headers.get('x-message-id') || undefined,
  };
}
