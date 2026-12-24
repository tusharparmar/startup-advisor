/** Progress is stored against `id`. Never reuse or rename one. */
export const DATA_ROOM = [
  { id: "dr-pitch", title: "Pitch deck" },
  { id: "dr-incorporation", title: "Certificate of incorporation, MOA and AOA (or LLP agreement)" },
  { id: "dr-pan", title: "PAN, TAN and GST certificates, where applicable" },
  { id: "dr-captable", title: "Current cap table and share certificates" },
  { id: "dr-founders", title: "Founders' and shareholders' agreements" },
  { id: "dr-financials", title: "Financial statements and monthly accounts" },
  { id: "dr-projections", title: "Financial projections" },
  { id: "dr-ip", title: "IP assignments and trademark filings" },
  { id: "dr-contracts", title: "Key customer and vendor contracts" },
  { id: "dr-team", title: "Team list and employment agreements" },
  { id: "dr-compliance", title: "Company and tax filing records" },
] as const;
