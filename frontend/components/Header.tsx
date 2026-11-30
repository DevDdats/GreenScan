import { Trash2, Wifi } from "lucide-react";
import { ConnectionStatus } from "@/types/sensor";
import { getStatusLabel } from "@/lib/firebase/greenscan";

interface HeaderProps {
  connectionStatus: ConnectionStatus;
}

export default function Header({ connectionStatus }: HeaderProps) {
  const statusColors = {
    DEMO: "text-slate-500",
    CONNECTED: "text-emerald-500",
    DISCONNECTED: "text-rose-500",
    NO_DATA: "text-amber-500",
  };

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-emerald-600 p-3 text-white">
          <Trash2 size={24} />
        </div>

        <div>
          <h1 className="text-xl font-bold">GreenScan</h1>
          <p className="text-sm text-slate-500">Pantau Tong Sampah Pintar</p>
          <p className="text-xs text-slate-400">Lokasi: Taman Warga RT 05</p>
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs">
        <Wifi size={15} className={statusColors[connectionStatus]} />
        <span>{getStatusLabel(connectionStatus)}</span>
      </div>
    </header>
  );
}
