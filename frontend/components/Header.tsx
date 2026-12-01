import Image from "next/image";
import { Trash2, Wifi, LogOut, User as UserIcon } from "lucide-react";
import { ConnectionStatus } from "@/types/sensor";
import { getStatusLabel } from "@/lib/firebase/greenscan";
import { User } from "firebase/auth";

interface HeaderProps {
  connectionStatus: ConnectionStatus;
  user?: User | null;
  onLogout?: () => void;
}

export default function Header({ connectionStatus, user, onLogout }: HeaderProps) {
  const statusColors = {
    DEMO: "text-slate-500",
    CONNECTED: "text-emerald-500",
    DISCONNECTED: "text-rose-500",
    NO_DATA: "text-amber-500",
    PERMISSION_DENIED: "text-red-600",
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

      <div className="flex items-center gap-3">
        {/* Connection Status */}
        <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs">
          <Wifi size={15} className={statusColors[connectionStatus]} />
          <span>{getStatusLabel(connectionStatus)}</span>
        </div>

        {/* User Info & Logout */}
        {user && (
          <div className="flex items-center gap-2">
            {/* User Info */}
            <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2">
              {user.photoURL ? (
                <Image
                  src={user.photoURL}
                  alt={user.displayName || "User"}
                  width={24}
                  height={24}
                  className="h-6 w-6 rounded-full"
                  unoptimized
                />
              ) : (
                <UserIcon size={16} className="text-slate-500" />
              )}
              <span className="text-xs text-slate-700">
                {user.displayName || user.email}
              </span>
            </div>

            {/* Logout Button */}
            {onLogout && (
              <button
                onClick={onLogout}
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 transition-colors hover:bg-slate-50"
                title="Keluar"
              >
                <LogOut size={16} />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
