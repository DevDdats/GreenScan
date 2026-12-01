import { CheckCircle2, AlertTriangle, AlertCircle, HelpCircle } from "lucide-react";
import { SensorMode } from "@/types/sensor";

interface StatusOverviewProps {
  mode: SensorMode;
  title: string;
  description: string;
}

const modeStyles = {
  SAFE: {
    banner: "border-emerald-200 bg-emerald-50",
    badge: "bg-emerald-100 text-emerald-700",
    text: "text-emerald-700",
    icon: CheckCircle2,
  },
  WARNING: {
    banner: "border-amber-200 bg-amber-50",
    badge: "bg-amber-100 text-amber-700",
    text: "text-amber-700",
    icon: AlertTriangle,
  },
  DANGER: {
    banner: "border-rose-200 bg-rose-50",
    badge: "bg-rose-100 text-rose-700",
    text: "text-rose-700",
    icon: AlertCircle,
  },
  UNKNOWN: {
    banner: "border-slate-200 bg-slate-50",
    badge: "bg-slate-100 text-slate-700",
    text: "text-slate-700",
    icon: HelpCircle,
  },
};

export default function StatusOverview({
  mode,
  title,
  description,
}: StatusOverviewProps) {
  const style = modeStyles[mode];
  const StatusIcon = style.icon;

  return (
    <section
      className={`flex items-center gap-3 rounded-xl border p-4 ${style.banner}`}
    >
      <div className={`rounded-lg p-2 ${style.badge}`}>
        <StatusIcon size={24} />
      </div>

      <div>
        <p className={`text-xs font-bold ${style.text}`}>{title}</p>
        <p className="text-sm font-medium">{description}</p>
      </div>
    </section>
  );
}
