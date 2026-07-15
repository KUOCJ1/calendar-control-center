import { databaseConfigured, smtpConfigured } from "./env";
import { sendMail } from "./mailer";
import { recordNotificationLog } from "./repository";

export type Message = {
  subject: string;
  body: string;
};

export async function sendOrPreview(input: {
  recipients: string[];
  message: Message;
  metadata?: Record<string, unknown>;
}) {
  const recipients = [...new Set(input.recipients.filter(Boolean))];

  if (!smtpConfigured()) {
    return {
      ok: true,
      mode: "preview-only",
      recipients,
      preview: input.message,
      metadata: input.metadata,
      requiredEnv: ["SMTP_HOST", "SMTP_USER", "SMTP_APP_PASSWORD", "SMTP_FROM"]
    };
  }

  try {
    const info = await sendMail({
      to: recipients,
      subject: input.message.subject,
      text: input.message.body
    });

    if (databaseConfigured()) {
      await recordNotificationLog({
        subject: input.message.subject,
        recipients,
        status: "sent"
      });
    }

    return {
      ok: true,
      mode: "sent",
      recipients,
      messageId: info.messageId,
      metadata: input.metadata
    };
  } catch (error) {
    if (databaseConfigured()) {
      await recordNotificationLog({
        subject: input.message.subject,
        recipients,
        status: "failed",
        errorMessage: error instanceof Error ? error.message : "Unknown mail error"
      });
    }

    return {
      ok: false,
      mode: "failed",
      recipients,
      error: error instanceof Error ? error.message : "Unknown mail error",
      metadata: input.metadata
    };
  }
}
