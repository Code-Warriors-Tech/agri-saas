import { brevoRequest, getBrevoApiKey } from "./brevo";

type SendWhatsAppInput = {
  to: string;
  title: string;
  message: string;
};

export async function sendWhatsApp({ to, title, message }: SendWhatsAppInput) {
  const senderNumber = process.env.BREVO_WHATSAPP_SENDER?.trim();
  const templateId = Number(process.env.BREVO_WHATSAPP_TEMPLATE_ID?.trim());

  if (!getBrevoApiKey() || !senderNumber || !templateId) {
    console.info("[whatsapp]", { to, title, message });
    return;
  }

  const response = await brevoRequest("/whatsapp/sendMessage", {
    method: "POST",
    body: JSON.stringify({
      senderNumber,
      contactNumbers: [to.replace(/^\+/, "")],
      templateId,
      bodyVariables: [title, message],
    }),
  });

  if (!response) {
    console.info("[whatsapp]", { to, title, message });
  }
}
