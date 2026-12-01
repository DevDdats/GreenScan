import { SensorMode } from "@/types/sensor";

interface CapacityCardProps {
  mode: SensorMode;
  capacity: number;
  status: string;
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

export default function CapacityCard({
  mode,
  capacity,
  status,
  title,
  description,
}: CapacityCardProps) {
  const style = modeStyles[mode];

  return (
    <div
      className={`rounded-2xl border bg-white p-5 shadow-sm ${style.border}`}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-500">
          ISI TONG SAMPAH
        </h2>

        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${style.badge}`}
        >
          {status}
        </span>
      </div>

      <div className="mt-6 flex items-center gap-5">
        <div className="flex h-24 w-[70px] items-end overflow-hidden rounded-lg border-4 border-slate-300 bg-slate-100">
          <div
            className={`w-full transition-all duration-500 ${style.accent}`}
            style={{ height: `${capacity}%` }}
          />
        </div>

        <div>
          <p className="text-4xl font-bold">
            {capacity}
            <span className="text-xl text-slate-400">%</span>
          </p>

          <p className="text-xs text-slate-500">Kapasitas terisi</p>
        </div>
      </div>

      <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-500 ${style.accent}`}
          style={{ width: `${capacity}%` }}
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
