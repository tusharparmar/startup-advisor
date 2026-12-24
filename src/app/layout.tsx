import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Startup Advisor", template: "%s · Startup Advisor" },
  description: "Run your startup: goals, checklists, finance, fundraising, team and compliance.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
