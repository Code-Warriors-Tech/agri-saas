import { brevoRequest, getBrevoApiKey } from "./brevo";

type SendSmsInput = {
  to: string;
  content: string;
};

export async function sendSms({ to, content }: SendSmsInput) {
  const sender = process.env.BREVO_SMS_SENDER?.trim();
  if (!getBrevoApiKey() || !sender) {
    console.info("[sms]", { to, content });
    return;
  }

  const response = await brevoRequest("/transactionalSMS/send", {
    method: "POST",
    body: JSON.stringify({
      sender,
      recipient: to,
      content,
      type: "transactional",
    }),
  });

  if (!response) {
    console.info("[sms]", { to, content });
  }
}
