import { z } from "zod";
import { date, optionalDate, optionalText, text } from "@/lib/fields";
import { CATEGORIES, DOC_TYPES, REPEATS } from "./logic";

const keys = <K extends string>(record: Record<K, string>) => z.enum(Object.keys(record) as [K, ...K[]]);

export const deadlineSchema = z.object({
  title: text(),
  category: keys(CATEGORIES),
  dueDate: date,
  repeat: keys(REPEATS),
  notes: optionalText(1000),
});

export const documentSchema = z.object({
  title: text(),
  type: keys(DOC_TYPES),
  counterparty: optionalText(100),
  signedDate: optionalDate,
  expiryDate: optionalDate,
  // Only web links: a `javascript:` URL would run in the reader's session.
  link: z.preprocess((v) => (v === "" || v === undefined ? null : v), z.url({ protocol: /^https?$/, error: "Enter an http or https link" }).max(500).nullable()),
  notes: optionalText(1000),
});
