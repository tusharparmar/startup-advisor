export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-4 p-4">
      <p className="text-center text-lg font-semibold text-primary">Startup Advisor</p>
      <div className="rounded-lg border border-border bg-surface p-6">{children}</div>
    </main>
  );
}
