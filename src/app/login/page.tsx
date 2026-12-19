import { redirect } from "next/navigation";
import { BookOpen, Leaf } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { LanguageToggle, T } from "@/lib/i18n";
import { LoginForm } from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const user = await getCurrentUser();
  const demoMode = isDemoModeEnabled();
  const params = await searchParams;

  if (user) {
    redirect(user.role === "ADMIN" ? "/admin" : "/account");
  }

  return (
    <div className="mx-auto max-w-lg py-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-3 flex justify-end">
          <LanguageToggle />
        </div>
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <BookOpen className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-xl font-bold tracking-tight text-slate-900">
            <T k="auth.loginTitle" />
          </h2>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Leaf className="h-3.5 w-3.5 text-emerald-600" />
            <T k="auth.loginSubtitle" />
          </p>
        </div>

        <LoginForm nextPath={params.next} initialDemoMode={demoMode} />
      </div>
    </div>
  );
}
