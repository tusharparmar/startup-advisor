import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { addHolding, addInvestor, addRound, deleteInvestor, setDataRoomItem } from "@/modules/fundraising/actions";
import { getCapTable, getPipeline } from "@/modules/fundraising/queries";
import { addDeadline, addDocument, completeDeadline } from "@/modules/legal/actions";
import { getLegal } from "@/modules/legal/queries";
import { addCandidate, addPerson, addRole, deletePerson, updatePerson } from "@/modules/team/actions";
import { getTeam } from "@/modules/team/queries";
import { addMember, form, makeWorkspace, signInAs } from "./helpers";

describe("fundraising", () => {
  it("totals commitments and works out ownership", async () => {
    const ws = await makeWorkspace();
    signInAs(ws.owner);
    await addRound(ws.slug, {}, form({ name: "Seed", target: "100", status: "open" }));
    const round = await db.fundingRound.findFirstOrThrow({ where: { workspaceId: ws.id } });
    await addInvestor(ws.slug, {}, form({ name: "A", roundId: round.id, stage: "committed", amount: "40" }));
    await addInvestor(ws.slug, {}, form({ name: "B", roundId: round.id, stage: "meeting", amount: "60" }));
    expect((await getPipeline(ws.slug)).rounds[0].committedMinor).toBe(BigInt(4000));
    await addHolding(ws.slug, {}, form({ holderName: "X", holderType: "founder", shareClass: "Equity", shares: "7,500" }));
    await addHolding(ws.slug, {}, form({ holderName: "Y", holderType: "founder", shareClass: "Equity", shares: "2500" }));
    expect((await getCapTable(ws.slug)).rows.map((r) => r.percent.toFixed(2))).toEqual(["75.00", "25.00"]);
  });

  it("refuses other workspaces and members without the grant", async () => {
    const ws = await makeWorkspace();
    signInAs(ws.owner);
    await addInvestor(ws.slug, {}, form({ name: "A", stage: "lead" }));
    const investor = await db.investor.findFirstOrThrow({ where: { workspaceId: ws.id } });

    const other = await makeWorkspace();
    signInAs(other.owner);
    await expect(getPipeline(ws.slug)).rejects.toThrow("NOT_FOUND");
    await expect(getCapTable(ws.slug)).rejects.toThrow("NOT_FOUND");
    expect((await deleteInvestor(other.slug, {}, form({ investorId: investor.id }))).error).toBeDefined();

    signInAs((await addMember(ws.id, "member")).user);
    await expect(getPipeline(ws.slug)).rejects.toThrow("NOT_FOUND");
    await expect(getCapTable(ws.slug)).rejects.toThrow("NOT_FOUND");
    expect((await setDataRoomItem(ws.slug, {}, form({ itemId: "dr-pitch", done: "true" }))).error).toBeDefined();
    expect((await addHolding(ws.slug, {}, form({ holderName: "me", holderType: "founder", shareClass: "E", shares: "1" }))).error).toBeDefined();
  });
});

describe("team", () => {
  it("hides salaries, emails and candidates from members", async () => {
    const ws = await makeWorkspace();
    signInAs(ws.owner);
    await addPerson(ws.slug, {}, form({ name: "Asha", title: "Dev", type: "employee", email: "a@example.test", salary: "90000" }));
    await addRole(ws.slug, {}, form({ title: "Designer" }));
    const role = await db.openRole.findFirstOrThrow({ where: { workspaceId: ws.id } });
    await addCandidate(ws.slug, {}, form({ roleId: role.id, name: "Ravi" }));
    expect((await getTeam(ws.slug)).people[0].monthlySalaryMinor).toBe(BigInt(9000000));

    signInAs((await addMember(ws.id, "member")).user);
    const seen = await getTeam(ws.slug);
    expect(seen.people[0]).toMatchObject({ monthlySalaryMinor: null, email: null, onboarding: [] });
    expect(seen.roles[0].candidates).toEqual([]);
    expect((await addRole(ws.slug, {}, form({ title: "x" }))).error).toBeDefined();

    signInAs((await addMember(ws.id, "member", ["salaries"])).user);
    expect((await getTeam(ws.slug)).people[0].monthlySalaryMinor).toBe(BigInt(9000000));
  });

  it("keeps pay when an edit doesn't include it", async () => {
    const ws = await makeWorkspace();
    signInAs(ws.owner);
    await addPerson(ws.slug, {}, form({ name: "Asha", title: "Dev", type: "employee", salary: "100" }));
    const person = await db.person.findFirstOrThrow({ where: { workspaceId: ws.id } });
    expect((await updatePerson(ws.slug, {}, form({ personId: person.id, title: "Lead" }))).ok).toBe(true);
    expect((await db.person.findUniqueOrThrow({ where: { id: person.id } })).monthlySalaryMinor).toBe(BigInt(10000));
  });

  it("refuses other workspaces", async () => {
    const ws = await makeWorkspace();
    signInAs(ws.owner);
    await addPerson(ws.slug, {}, form({ name: "Asha", title: "Dev", type: "employee" }));
    const person = await db.person.findFirstOrThrow({ where: { workspaceId: ws.id } });
    const other = await makeWorkspace();
    signInAs(other.owner);
    await expect(getTeam(ws.slug)).rejects.toThrow("NOT_FOUND");
    expect((await deletePerson(other.slug, {}, form({ personId: person.id }))).error).toBeDefined();
  });
});

describe("legal", () => {
  it("schedules the next deadline once", async () => {
    const ws = await makeWorkspace();
    signInAs(ws.owner);
    await addDeadline(ws.slug, {}, form({ title: "Filing", category: "tax", dueDate: "2026-01-31", repeat: "monthly" }));
    const first = await db.deadline.findFirstOrThrow({ where: { workspaceId: ws.id } });
    await completeDeadline(ws.slug, {}, form({ deadlineId: first.id }));
    expect((await completeDeadline(ws.slug, {}, form({ deadlineId: first.id }))).error).toBeDefined();
    const { deadlines } = await getLegal(ws.slug);
    expect(deadlines.map((d) => d.dueDate.toISOString().slice(0, 10))).toEqual(["2026-02-28"]);
  });

  it("rejects script links, members and outsiders", async () => {
    const ws = await makeWorkspace();
    signInAs(ws.owner);
    expect((await addDocument(ws.slug, {}, form({ title: "x", type: "other", link: "javascript:alert(1)" }))).error).toBeDefined();
    signInAs((await addMember(ws.id, "member")).user);
    expect((await addDocument(ws.slug, {}, form({ title: "x", type: "other" }))).error).toBeDefined();
    signInAs((await makeWorkspace()).owner);
    await expect(getLegal(ws.slug)).rejects.toThrow("NOT_FOUND");
  });
});
