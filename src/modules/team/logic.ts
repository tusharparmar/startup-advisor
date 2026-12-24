export const PERSON_TYPES = { founder: "Founder", employee: "Employee", contractor: "Contractor", intern: "Intern" } as const;
export const ROLE_STATUS = { open: "Open", on_hold: "On hold", filled: "Filled", cancelled: "Cancelled" } as const;
export const CANDIDATE_STAGES = { applied: "Applied", screen: "Screening", interview: "Interview", offer: "Offer", hired: "Hired", rejected: "Rejected" } as const;

export const ONBOARDING_TASKS = [
  "Sign offer letter or contract",
  "Sign confidentiality and IP assignment",
  "Collect PAN and bank details",
  "Set up email and tool access",
  "Agree goals for the first 30 days",
];
