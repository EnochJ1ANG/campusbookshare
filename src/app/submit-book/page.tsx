import { requirePageAuth } from "@/lib/auth";
import { SubmitBookForm } from "@/components/SubmitBookForm";
import { T } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function SubmitBookPage() {
  await requirePageAuth("STUDENT", "/submit-book");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          <T k="sub.title" />
        </h2>
        <p className="text-sm text-slate-600">
          <T k="sub.subtitle" />
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <SubmitBookForm />
      </div>
    </div>
  );
}
