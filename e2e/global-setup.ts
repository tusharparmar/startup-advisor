import "dotenv/config";
import { execSync } from "node:child_process";
import { rm } from "node:fs/promises";

export default async function setup() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("Set TEST_DATABASE_URL (see .env.example). The tests write to that database.");
  if (url === process.env.DATABASE_URL) throw new Error("TEST_DATABASE_URL must not be the development database.");
  // Only applies migrations. Tests use unique names, so old rows don't matter.
  execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" });
  await rm(".mail/e2e", { recursive: true, force: true });
}
