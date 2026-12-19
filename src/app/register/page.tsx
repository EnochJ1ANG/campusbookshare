import { redirect } from "next/navigation";
import { UserPlus } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { RegisterForm } from "@/components/RegisterForm";
import { T } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect(user.role === "ADMIN" ? "/admin" : "/account");
  }

  return (
    <div className="mx-auto max-w-lg py-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
            <UserPlus className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-xl font-bold tracking-tight text-slate-900">
            <T k="auth.registerTitle" />
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            <T k="auth.registerSubtitle" />
          </p>
        </div>

        <RegisterForm />
      </div>
    </div>
  );
}
