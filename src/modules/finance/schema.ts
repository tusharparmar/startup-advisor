import { z } from "zod";
import { date, money, optionalText, signedMoney, text } from "@/lib/fields";
import { today } from "@/lib/dates";

const pastDate = date.refine((d) => d <= today(), "Can't be in the future");

export const transactionSchema = z.object({
  date: pastDate,
  kind: z.enum(["income", "expense", "funding"]),
  category: text(60),
  description: optionalText(300),
  amount: money,
});

export const balanceSchema = z.object({ date: pastDate, amount: signedMoney });

export const budgetSchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Choose a month"),
  category: text(60),
  amount: money,
});
