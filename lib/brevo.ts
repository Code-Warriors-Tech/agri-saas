export function getBrevoApiKey() {
  const explicit = process.env.BREVO_API_KEY?.trim();
  if (explicit) {
    return explicit;
  }

  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpPass?.startsWith("xkeysib-")) {
    return smtpPass;
  }

  return null;
}

export async function brevoRequest(path: string, init: RequestInit) {
  const apiKey = getBrevoApiKey();
  if (!apiKey) {
    return null;
  }

  const response = await fetch(`https://api.brevo.com/v3${path}`, {
    ...init,
    headers: {
      "api-key": apiKey,
      accept: "application/json",
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Brevo API ${path} failed (${response.status}): ${body}`);
  }

  return response;
}
