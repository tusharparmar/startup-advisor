import { z } from "zod";
import { id, optionalDate, optionalEmail, optionalMoney, optionalText, text } from "@/lib/fields";
import { CANDIDATE_STAGES, PERSON_TYPES, ROLE_STATUS } from "./logic";

const keys = <K extends string>(record: Record<K, string>) => z.enum(Object.keys(record) as [K, ...K[]]);

export const personSchema = z.object({
  name: text(100),
  title: text(100),
  type: keys(PERSON_TYPES),
  email: optionalEmail,
  startDate: optionalDate,
  salary: optionalMoney.optional(),
});

export const personUpdateSchema = z.object({
  personId: id,
  title: text(100),
  endDate: optionalDate,
  salary: optionalMoney.optional(),
});

export const roleSchema = z.object({ title: text(100) });
export const roleStatusSchema = z.object({ roleId: id, status: keys(ROLE_STATUS) });
export const candidateSchema = z.object({ roleId: id, name: text(100), email: optionalEmail, notes: optionalText(1000) });
export const candidateStageSchema = z.object({ candidateId: id, stage: keys(CANDIDATE_STAGES) });
