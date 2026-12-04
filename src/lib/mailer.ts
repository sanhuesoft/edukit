import nodemailer from "nodemailer";

export interface SendMailOptions {
  subject: string;
  replyTo: string;
  html: string;
  text: string;
}

export interface SendMailResult {
  delivered: boolean;
  mode: "smtp" | "dev_logged";
}

const DEFAULT_CONTACT_RECIPIENT_EMAIL = "contacto@profekit.cl";

function getSmtpConfig() {
  const host = (process.env.SMTP_HOST || process.env.SMTP_SERVER || "").trim();
  const user = (process.env.SMTP_USER || process.env.SMTP_EMAIL || "").trim();
  const pass = (process.env.SMTP_PASS || process.env.SMTP_PASSWORD || "").trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const secure =
    process.env.SMTP_SECURE === "true" ||
    (process.env.SMTP_SECURE !== "false" && port === 465);
  const from =
    process.env.SMTP_FROM?.trim() ||
    `ProfeKit Horarios <${user}>`;
  const to =
    process.env.CONTACT_RECIPIENT_EMAIL?.trim() ||
    DEFAULT_CONTACT_RECIPIENT_EMAIL;

  return { host, user, pass, port, secure, from, to };
}

export function isSmtpConfigured(): boolean {
  const { host, user, pass, to } = getSmtpConfig();
  return Boolean(host && user && pass && to);
}

export async function sendContactEmail(
  options: SendMailOptions
): Promise<SendMailResult> {
  const config = getSmtpConfig();

  if (!config.host || !config.user || !config.pass || !config.to) {
    if (process.env.NODE_ENV !== "production") {
      console.info(
        "[ProfeKit Horarios · SMTP no configurado aún — registro local]",
        {
          subject: options.subject,
          replyTo: options.replyTo,
          text: options.text,
        }
      );
      return { delivered: true, mode: "dev_logged" };
    }

    throw new Error(
      "El servicio de correo aún no está configurado en el servidor."
    );
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
  });

  await transporter.sendMail({
    from: config.from,
    to: config.to,
    replyTo: options.replyTo,
    subject: options.subject,
    text: options.text,
    html: options.html,
  });

  return { delivered: true, mode: "smtp" };
}
