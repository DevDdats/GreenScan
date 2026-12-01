import { Wind } from "lucide-react";
import { SensorMode } from "@/types/sensor";

interface GasCardProps {
  mode: SensorMode;
  gasPpm: number | null;
  gasStatus: string;
  title: string;
  description: string;
}

const modeStyles = {
  SAFE: {
    banner: "border-emerald-200 bg-emerald-50",
    border: "border-emerald-200",
    badge: "bg-emerald-100 text-emerald-700",
    accent: "bg-emerald-500",
    text: "text-emerald-700",
  },
  WARNING: {
    banner: "border-amber-200 bg-amber-50",
    border: "border-amber-300",
    badge: "bg-amber-100 text-amber-700",
    accent: "bg-amber-500",
    text: "text-amber-700",
  },
  DANGER: {
    banner: "border-rose-200 bg-rose-50",
    border: "border-rose-300",
    badge: "bg-rose-100 text-rose-700",
    accent: "bg-rose-600",
    text: "text-rose-700",
  },
  UNKNOWN: {
    banner: "border-slate-200 bg-slate-50",
    border: "border-slate-300",
    badge: "bg-slate-100 text-slate-700",
    accent: "bg-slate-500",
    text: "text-slate-700",
  },
};

export default function GasCard({
  mode,
  gasPpm,
  gasStatus,
  title,
  description,
}: GasCardProps) {
  const style = modeStyles[mode];

  // Jika data PPM tidak tersedia
  if (gasPpm === null || gasPpm === undefined) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-500">
            GAS METANA (MQ-4)
          </h2>

          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500">
            TIDAK TERSEDIA
          </span>
        </div>

        <div className="mt-7 flex items-center gap-5">
          <div className="rounded-full bg-slate-100 p-5 text-slate-400">
            <Wind size={34} />
          </div>

          <div>
            <p className="text-2xl font-bold text-slate-400">—</p>
            <p className="text-xs text-slate-500">Data belum tersedia</p>
          </div>
        </div>

        <div className="mt-7 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h3 className="font-bold text-slate-600">Data Gas Belum Tersedia</h3>
          <p className="mt-1 text-xs text-slate-500">
            Sensor belum mengirimkan data gas metana.
          </p>
        </div>
      </div>
    );
  }

  // Progress bar percentage (asumsi maksimal 1000 PPM)
  const progressPercent = Math.min((gasPpm / 1000) * 100, 100);

  return (
    <div
      className={`rounded-2xl border bg-white p-5 shadow-sm ${style.border}`}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-500">
          GAS METANA (MQ-4)
        </h2>

        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${style.badge}`}
        >
          {gasStatus}
        </span>
      </div>

      <div className="mt-7 flex items-center gap-5">
        <div className={`rounded-full p-5 ${style.badge}`}>
          <Wind size={34} />
        </div>

        <div>
          <p className="text-4xl font-bold">
            {gasPpm}
            <span className="ml-1 text-sm text-slate-400">PPM</span>
          </p>

          <p className="text-xs text-slate-500">Nilai gas metana</p>
        </div>
      </div>

      <div className="mt-7 flex justify-between text-[10px] text-slate-500">
        <span>Normal</span>
        <span>Waspada</span>
        <span>Bahaya</span>
      </div>

      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-500 ${style.accent}`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div
        className={`mt-6 rounded-xl border p-4 ${style.banner} ${style.border}`}
      >
        <h3 className={`font-bold ${style.text}`}>{title}</h3>

        <p className="mt-1 text-xs text-slate-600">{description}</p>
      </div>
    </div>
  );
}
