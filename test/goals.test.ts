import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { addKeyResult, createGoal, deleteGoal, recordProgress, updateGoal } from "@/modules/goals/actions";
import { getGoal, listGoals } from "@/modules/goals/queries";
import { setStage } from "@/modules/workspace/actions";
import { addMember, form, makeWorkspace, signInAs } from "./helpers";

async function withGoal() {
  const ws = await makeWorkspace();
  signInAs(ws.owner);
  await createGoal(ws.slug, {}, form({ title: "Ship" }));
  const goal = await db.goal.findFirstOrThrow({ where: { workspaceId: ws.id } });
  return { ws, goal };
}

describe("goals", () => {
  it("records progress with history", async () => {
    const { ws, goal } = await withGoal();
    await addKeyResult(ws.slug, {}, form({ goalId: goal.id, title: "Users", startValue: "0", targetValue: "10" }));
    const kr = await db.keyResult.findFirstOrThrow({ where: { goalId: goal.id } });
    expect((await recordProgress(ws.slug, {}, form({ keyResultId: kr.id, value: "4" }))).ok).toBe(true);
    const found = await getGoal(ws.slug, goal.id);
    expect(found?.goal.progress).toBe(40);
    expect(found?.history).toHaveLength(1);
  });

  it("refuses a user from another workspace", async () => {
    const { ws, goal } = await withGoal();
    const other = await makeWorkspace();
    signInAs(other.owner);

    await expect(listGoals(ws.slug)).rejects.toThrow("NOT_FOUND");
    expect((await createGoal(ws.slug, {}, form({ title: "Intrude" }))).error).toBeDefined();
    // Using their own workspace with someone else's id must not work either.
    expect((await deleteGoal(other.slug, {}, form({ goalId: goal.id }))).error).toBeDefined();
    expect((await updateGoal(other.slug, {}, form({ goalId: goal.id, title: "x", status: "dropped" }))).error).toBeDefined();
    expect((await addKeyResult(other.slug, {}, form({ goalId: goal.id, title: "x", startValue: "0", targetValue: "1" }))).error).toBeDefined();
    expect(await getGoal(other.slug, goal.id)).toBeNull();
    expect((await createGoal(other.slug, {}, form({ title: "x", ownerId: ws.ownerMember.id }))).error).toBeDefined();
    expect((await db.goal.findUniqueOrThrow({ where: { id: goal.id } })).title).toBe("Ship");
  });

  it("refuses signed-out users", async () => {
    const { ws } = await withGoal();
    signInAs(null);
    expect((await createGoal(ws.slug, {}, form({ title: "x" }))).error).toBeDefined();
    await expect(listGoals(ws.slug)).rejects.toThrow("REDIRECT /sign-in");
  });

  it("doesn't reveal finance figures to a member without access", async () => {
    const { ws, goal } = await withGoal();
    await db.balanceSnapshot.create({ data: { workspaceId: ws.id, date: new Date("2026-01-01"), amountMinor: BigInt(12345600), currency: "INR" } });
    await addKeyResult(ws.slug, {}, form({ goalId: goal.id, title: "Cash", startValue: "0", targetValue: "500000", metric: "cash_balance" }));
    expect((await getGoal(ws.slug, goal.id))?.goal.keyResults[0].currentText).toContain("1,23,456");

    signInAs((await addMember(ws.id, "member")).user);
    const kr = (await getGoal(ws.slug, goal.id))!.goal.keyResults[0];
    expect(kr).toMatchObject({ currentText: "Needs finance access", targetText: "—", progress: null });
    const attempt = await addKeyResult(ws.slug, {}, form({ goalId: goal.id, title: "x", startValue: "0", targetValue: "1", metric: "cash_balance" }));
    expect(attempt.error).toContain("permission");
  });

  it("doesn't let a member change the stage", async () => {
    const ws = await makeWorkspace();
    signInAs((await addMember(ws.id, "member")).user);
    expect((await setStage(ws.slug, {}, form({ stage: "growth" }))).error).toContain("permission");
  });
});
