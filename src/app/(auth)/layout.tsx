import { Logo } from "@/components/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grain flex min-h-dvh flex-col px-5 py-6">
      <Logo />
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col py-6 sm:justify-center sm:py-10">
        <div className="clair rounded-[2rem] px-5 py-8 sm:px-9 sm:py-10">{children}</div>
      </div>
    </main>
  );
}
