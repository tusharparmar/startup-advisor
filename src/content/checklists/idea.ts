import type { Checklist } from "./types";

export const idea: Checklist = {
  stage: "idea",
  title: "Idea",
  summary: "Prove the problem is real before building.",
  items: [
    { id: "idea-problem", module: "general",
      title: "Write down the problem and who has it",
      why: "A clear problem statement keeps the team building the same thing." },
    { id: "idea-interviews", module: "general",
      title: "Talk to potential customers",
      why: "Conversations show whether the pain is real and worth paying to solve." },
    { id: "idea-competitors", module: "general",
      title: "List the alternatives people use today",
      why: "You're competing with spreadsheets and doing nothing, not only other startups." },
    { id: "idea-market", module: "general",
      title: "Estimate the market you can realistically reach",
      why: "It tells you whether the business can get big enough to matter." },
    { id: "idea-cofounders", module: "legal", regulated: true,
      title: "Agree co-founder roles, equity and vesting in writing",
      why: "Unclear ownership is a common source of founder disputes and worries investors." },
    { id: "idea-budget", module: "finance", regulated: true,
      title: "Decide how much money and time you can put in",
      why: "Knowing your limit tells you how long you have to find evidence." },
  ],
};
