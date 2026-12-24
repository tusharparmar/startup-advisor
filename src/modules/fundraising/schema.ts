import { z } from "zod";
import { id, money, optionalDate, optionalEmail, optionalId, optionalMoney, optionalText, text } from "@/lib/fields";
import { HOLDER_TYPES, INVESTOR_STAGES } from "./logic";

const stage = z.enum(Object.keys(INVESTOR_STAGES) as [keyof typeof INVESTOR_STAGES]);

export const roundSchema = z.object({ name: text(60), target: money, status: z.enum(["planned", "open", "closed"]) });
export const roundStatusSchema = z.object({ roundId: id, status: z.enum(["planned", "open", "closed"]) });

export const investorSchema = z.object({
  name: text(100),
  firm: optionalText(100),
  email: optionalEmail,
  roundId: optionalId,
  stage,
  amount: optionalMoney,
  nextStep: optionalText(300),
  nextStepDate: optionalDate,
});

export const investorUpdateSchema = z.object({
  investorId: id,
  stage,
  amount: optionalMoney,
  nextStep: optionalText(300),
  nextStepDate: optionalDate,
});

export const holdingSchema = z.object({
  holderName: text(100),
  holderType: z.enum(Object.keys(HOLDER_TYPES) as [keyof typeof HOLDER_TYPES]),
  shareClass: text(40),
  shares: z.string().trim().transform((v) => v.replace(/,/g, "")).pipe(z.string().regex(/^[1-9]\d{0,14}$/, "Enter a whole number of shares")),
});
