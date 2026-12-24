import { z } from "zod";
import { parseDate } from "./dates";
import { parseMoney } from "./money";

// Zod building blocks for form fields. Empty optional inputs become null.

const blankToNull = (value: unknown) => (typeof value === "string" && value.trim() === "" ? null : (value ?? null));

export const id = z.string().min(1).max(64);
export const text = (max = 200) => z.string().trim().min(1, "Required").max(max);
export const optionalText = (max = 2000) => z.preprocess(blankToNull, z.string().trim().max(max).nullable());
export const optionalId = z.preprocess(blankToNull, id.nullable());
export const optionalEmail = z.preprocess(blankToNull, z.email().max(200).nullable());

const toDate = (value: string, ctx: z.RefinementCtx) => {
  const date = parseDate(value);
  if (date) return date;
  ctx.addIssue({ code: "custom", message: "Enter a valid date" });
  return z.NEVER;
};
export const date = z.string().transform(toDate);
export const optionalDate = z.preprocess(blankToNull, z.string().transform(toDate).nullable());

const toMoney = (value: string, ctx: z.RefinementCtx) => {
  const minor = parseMoney(value);
  if (minor !== null) return minor;
  ctx.addIssue({ code: "custom", message: "Enter an amount such as 150000 or 1,50,000.50" });
  return z.NEVER;
};
/** May be negative (an overdrawn balance). */
export const signedMoney = z.string().transform(toMoney);
export const money = signedMoney.refine((v) => v > BigInt(0), "Must be more than zero");
export const optionalMoney = z.preprocess(
  blankToNull,
  z.string().transform(toMoney).refine((v) => v >= BigInt(0), "Can't be negative").nullable(),
);

export const decimalText = z
  .string()
  .trim()
  .regex(/^-?\d{1,15}(\.\d{1,2})?$/, "Enter a number with up to 2 decimals");
