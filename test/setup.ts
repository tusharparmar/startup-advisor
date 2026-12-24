import "dotenv/config";
import { vi } from "vitest";
import { session } from "./session-state";

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;

// The signed-in user is whoever the test says it is.
vi.mock("@/lib/session", () => ({ getSessionUser: async () => session.user }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/headers", () => ({ headers: async () => new Headers(), cookies: async () => ({}) }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));
