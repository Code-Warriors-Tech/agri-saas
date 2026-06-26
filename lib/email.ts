import nodemailer from "nodemailer";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, "");
}

function getFromAddress() {
  return process.env.EMAIL_FROM?.trim() || "AgriSaaS <noreply@agrisaas.local>";
}

function getSmtpConfig() {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();

  if (!user || !pass) {
    return null;
  }

  const port = Number(process.env.SMTP_PORT?.trim() || 587);
  const secure = process.env.SMTP_SECURE === "true" || port === 465;

  return {
    host: process.env.SMTP_HOST?.trim() || "smtp-relay.brevo.com",
    port,
    secure,
    auth: { user, pass },
  };
}

async function sendViaSmtp({ to, subject, html, text }: SendEmailInput) {
  const config = getSmtpConfig();
  if (!config) {
    throw new Error("SMTP is not configured.");
  }

  const transporter = nodemailer.createTransport(config);
  await transporter.sendMail({
    from: getFromAddress(),
    to,
    subject,
    html,
    text: text ?? stripHtml(html),
  });
}

async function sendViaResend({ to, subject, html, text }: SendEmailInput) {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (!resendKey) {
    return false;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: getFromAddress(),
      to,
      subject,
      html,
      text: text ?? stripHtml(html),
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Email delivery failed: ${body}`);
  }

  return true;
}

export function isEmailConfigured() {
  return Boolean(getSmtpConfig() || process.env.RESEND_API_KEY?.trim());
}

export async function sendEmail(input: SendEmailInput) {
  if (getSmtpConfig()) {
    await sendViaSmtp(input);
    return;
  }

  const sentWithResend = await sendViaResend(input);
  if (sentWithResend) {
    return;
  }

  console.info("[email]", {
    to: input.to,
    subject: input.subject,
    text: input.text ?? stripHtml(input.html),
  });
}

export async function sendRequiredEmail(input: SendEmailInput) {
  if (!isEmailConfigured()) {
    throw new Error("Email delivery is not configured.");
  }

  await sendEmail(input);
}

export function buildAppUrl(path: string, request?: Request) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  if (request) {
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    const proto =
      request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol.replace(":", "");
    if (host) {
      return `${proto}://${host}${normalizedPath}`;
    }
  }

  const configured = process.env.NEXTAUTH_URL?.trim();
  if (configured) {
    return `${configured.replace(/\/$/, "")}${normalizedPath}`;
  }

  return normalizedPath;
}
