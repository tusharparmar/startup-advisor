import "dotenv/config";
import { hashPassword } from "better-auth/crypto";
import { db } from "../src/lib/db";
import { addDays, monthStart, today } from "../src/lib/dates";

const EMAIL = "founder@example.test";
const PASSWORD = "demo-password-123";

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("The demo data is for local development only.");
  if (await db.user.findUnique({ where: { email: EMAIL } })) {
    console.log("Demo data already exists.");
    return;
  }
  const userId = crypto.randomUUID();
  const workspaceId = crypto.randomUUID();
  const now = today();
  const rupees = (n: number) => BigInt(n) * BigInt(100);

  await db.user.create({
    data: {
      id: userId,
      name: "Demo Founder",
      email: EMAIL,
      emailVerified: true,
      accounts: { create: { id: crypto.randomUUID(), accountId: userId, providerId: "credential", password: await hashPassword(PASSWORD) } },
    },
  });
  await db.organization.create({
    data: {
      id: workspaceId,
      name: "Demo Startup",
      slug: "demo",
      createdAt: new Date(),
      profile: { create: { stage: "mvp" } },
      members: { create: { id: crypto.randomUUID(), userId, role: "owner", createdAt: new Date() } },
    },
  });
  await db.balanceSnapshot.create({ data: { workspaceId, date: addDays(monthStart(now, -3), -1), amountMinor: rupees(2_500_000), currency: "INR" } });
  await db.transaction.createMany({
    data: [-3, -2, -1].flatMap((offset) => [
      { workspaceId, date: monthStart(now, offset), kind: "expense" as const, category: "Salaries", amountMinor: rupees(200_000), currency: "INR" },
      { workspaceId, date: monthStart(now, offset), kind: "expense" as const, category: "Cloud", amountMinor: rupees(30_000), currency: "INR" },
      { workspaceId, date: monthStart(now, offset), kind: "income" as const, category: "Sales", amountMinor: rupees(50_000), currency: "INR" },
    ]),
  });
  await db.goal.create({
    data: {
      workspaceId,
      title: "Get the first 10 paying customers",
      dueDate: addDays(now, 60),
      keyResults: { create: { workspaceId, title: "Paying customers", startValue: 0, targetValue: 10, currentValue: 3 } },
    },
  });
  await db.deadline.create({ data: { workspaceId, title: "Example: review filings with your accountant", category: "company", dueDate: addDays(now, 14), anchorDay: addDays(now, 14).getUTCDate() } });
  console.log(`Demo ready. Sign in as ${EMAIL} with password ${PASSWORD}`);
}

main().finally(() => db.$disconnect());
