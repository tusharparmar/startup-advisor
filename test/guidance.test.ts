import { describe, expect, it } from "vitest";
import { CHECKLISTS } from "@/content/checklists";
import { db } from "@/lib/db";
import { makeGoal, setItemDone } from "@/modules/guidance/actions";
import { getChecklistState } from "@/modules/guidance/queries";
import { setStage } from "@/modules/workspace/actions";
import { form, makeWorkspace, signInAs } from "./helpers";

describe("guidance", () => {
  it("has unique item ids", () => {
    const ids = CHECKLISTS.flatMap((c) => c.items.map((i) => i.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("keeps progress across stage changes and makes a goal only once", async () => {
    const ws = await makeWorkspace();
    signInAs(ws.owner);
    await setItemDone(ws.slug, {}, form({ itemId: "idea-problem", done: "true" }));
    await setStage(ws.slug, {}, form({ stage: "growth" }));
    await makeGoal(ws.slug, {}, form({ itemId: "idea-market" }));
    await makeGoal(ws.slug, {}, form({ itemId: "idea-market" }));
    const state = await getChecklistState(ws.slug);
    expect(state.done.has("idea-problem")).toBe(true);
    expect(await db.goal.count({ where: { workspaceId: ws.id } })).toBe(1);
    expect((await setItemDone(ws.slug, {}, form({ itemId: "made-up", done: "true" }))).error).toBeDefined();
  });

  it("refuses a user from another workspace", async () => {
    const ws = await makeWorkspace();
    signInAs((await makeWorkspace()).owner);
    await expect(getChecklistState(ws.slug)).rejects.toThrow("NOT_FOUND");
    expect((await setItemDone(ws.slug, {}, form({ itemId: "idea-problem", done: "true" }))).error).toBeDefined();
    expect((await makeGoal(ws.slug, {}, form({ itemId: "idea-problem" }))).error).toBeDefined();
  });
});
