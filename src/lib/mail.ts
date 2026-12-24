import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import nodemailer from "nodemailer";

export type Mail = { to: string; subject: string; text: string };

export async function sendMail(mail: Mail): Promise<void> {
  const dir = process.env.MAIL_DIR;
  if (dir) {
    await mkdir(dir, { recursive: true });
    const name = `${Date.now()}-${crypto.randomUUID()}.json`;
    await writeFile(path.join(dir, name), JSON.stringify(mail, null, 2));
    return;
  }
  const url = process.env.SMTP_URL;
  if (!url) throw new Error("Email is not configured: set SMTP_URL (or MAIL_DIR for local development).");
  await nodemailer.createTransport(url).sendMail({ from: process.env.EMAIL_FROM, ...mail });
}
