import QRCode from "qrcode";
import { T } from "@/lib/i18n";

export async function QrCodeBadge({ copyId }: { copyId: string }) {
  const svgMarkup = await QRCode.toString(copyId, {
    type: "svg",
    margin: 1,
    width: 144,
    errorCorrectionLevel: "M",
    color: {
      dark: "#065f46",
      light: "#ffffff",
    },
  });

  return (
    <div className="inline-flex flex-col items-center rounded-xl border border-emerald-200 bg-white p-3 shadow-xs">
      <div
        className="h-32 w-32 overflow-hidden rounded-lg border border-slate-100 [&_svg]:h-full [&_svg]:w-full"
        aria-label={copyId}
        dangerouslySetInnerHTML={{ __html: svgMarkup }}
      />
      <p className="mt-2 font-mono text-xs font-bold tracking-wide text-emerald-800">
        {copyId}
      </p>
      <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
        <T k="common.qrScanLabel" />
      </p>
    </div>
  );
}
