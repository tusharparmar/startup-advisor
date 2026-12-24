import { z } from "zod";
import { decimalText, id, optionalDate, optionalId, optionalText, text } from "@/lib/fields";
import { METRICS, type Metric } from "./logic";

export const MODULES = ["finance", "fundraising", "team", "legal"] as const;

const optionalModule = z.preprocess((v) => (v === "" || v === undefined ? null : v), z.enum(MODULES).nullable());

export const goalSchema = z.object({
  title: text(),
  description: optionalText(),
  module: optionalModule,
  ownerId: optionalId,
  dueDate: optionalDate,
});

export const goalUpdateSchema = goalSchema.extend({
  goalId: id,
  status: z.enum(["on_track", "at_risk", "off_track", "achieved", "dropped"]),
});

export const keyResultSchema = z.object({
  goalId: id,
  title: text(),
  unit: optionalText(20),
  startValue: decimalText,
  targetValue: decimalText,
  metric: z.preprocess((v) => (v === "" || v === undefined ? null : v), z.enum(Object.keys(METRICS) as [Metric, ...Metric[]]).nullable()),
});

export const progressSchema = z.object({ keyResultId: id, value: decimalText, note: optionalText(500) });
