import nodemailer from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";
import { getBrevoApiKey } from "./brevo";
import { normalizeActionUrl } from "./security";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

type EmailSender = {
  name: string;
  email: string;
};

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, "");
}

function getFromAddress() {
  return process.env.EMAIL_FROM?.trim() || "AgriSaaS <noreply@agrisaas.local>";
}

export function parseEmailFrom(from: string): EmailSender {
  const trimmed = from.trim().replace(/^['"]|['"]$/g, "");
  const match = /^(.+?)\s*<([^>]+)>$/.exec(trimmed);
  if (match) {
    return { name: match[1].trim(), email: match[2].trim() };
  }

  return { name: "AgriSaaS", email: trimmed };
}

function getSmtpConfig() {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();

  if (!user || !pass || pass.startsWith("xkeysib-") || pass.startsWith("xsmtpsib-")) {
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

function getResendApiKey() {
  return process.env.RESEND_API_KEY?.trim() || null;
}

function isEmailConfigured() {
  return Boolean(getBrevoApiKey() || getSmtpConfig() || getResendApiKey());
}

function formatDeliveryError(error: unknown) {
  return error instanceof Error ? error.message : "Unknown email delivery error";
}

async function sendViaBrevoApi({ to, subject, html, text }: SendEmailInput) {
  const apiKey = getBrevoApiKey();
  if (!apiKey) {
    return false;
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: parseEmailFrom(getFromAddress()),
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text ?? stripHtml(html),
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Brevo API email failed (${response.status}): ${body}`);
  }

  return true;
}

async function sendViaSmtp({ to, subject, html, text }: SendEmailInput) {
  const config = getSmtpConfig();
  if (!config) {
    return false;
  }

  const transportOptions = {
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: config.auth,
    requireTLS: !config.secure,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
    tls: {
      minVersion: "TLSv1.2",
    },
  } as SMTPTransport.Options;

  const transporter = nodemailer.createTransport(transportOptions);

  await transporter.sendMail({
    from: getFromAddress(),
    to,
    subject,
    html,
    text: text ?? stripHtml(html),
  });

  return true;
}

async function sendViaResend({ to, subject, html, text }: SendEmailInput) {
  const resendKey = getResendApiKey();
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
    throw new Error(`Resend email failed (${response.status}): ${body}`);
  }

  return true;
}

export async function sendEmail(input: SendEmailInput) {
  const failures: string[] = [];

  if (getBrevoApiKey()) {
    try {
      if (await sendViaBrevoApi(input)) {
        return;
      }
    } catch (error) {
      failures.push(formatDeliveryError(error));
    }
  }

  if (getSmtpConfig()) {
    try {
      if (await sendViaSmtp(input)) {
        return;
      }
    } catch (error) {
      failures.push(formatDeliveryError(error));
    }
  }

  if (getResendApiKey()) {
    try {
      if (await sendViaResend(input)) {
        return;
      }
    } catch (error) {
      failures.push(formatDeliveryError(error));
    }
  }

  if (failures.length > 0) {
    throw new Error(failures.join(" | "));
  }

  console.info("[email]", {
    to: input.to,
    subject: input.subject,
    text: input.text ?? stripHtml(input.html),
  });
}

export async function sendRequiredEmail(input: SendEmailInput) {
  if (!isEmailConfigured()) {
    throw new Error(
      "Email delivery is not configured. Set BREVO_API_KEY (recommended) or SMTP_USER/SMTP_PASS on the server.",
    );
  }

  await sendEmail(input);
}

export function buildAppUrl(path: string, request?: Request) {
  const normalizedPath = normalizeActionUrl(path, "/");

  // Email links must point to the public application URL. Deployment request
  // hosts can be internal (or a preview hostname), so do not prefer them over
  // the explicitly configured public origin.
  const configured = process.env.APP_URL?.trim() || process.env.NEXTAUTH_URL?.trim();
  if (configured) {
    try {
      return new URL(normalizedPath, configured).toString();
    } catch {
      console.warn("[email] Ignoring invalid APP_URL/NEXTAUTH_URL while building email link.");
    }
  }

  if (request) {
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    const proto =
      request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol.replace(":", "");
    if (host) {
      try {
        return new URL(normalizedPath, `${proto}://${host}`).toString();
      } catch {
        // Fall through to the request origin below.
      }
    }

    return new URL(normalizedPath, request.url).toString();
  }

  return normalizedPath;
}
