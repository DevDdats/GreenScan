import { Info, Trash2, Activity } from "lucide-react";

export default function InformationPanel() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <Info size={20} className="text-blue-500" />
        <h2 className="font-bold">Apa Artinya Angka-Angka Ini?</h2>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-slate-50 p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold">
            <Trash2 size={16} />
            Kapasitas Tong Sampah
          </h3>

          <p className="mt-2 text-sm text-slate-600">
            Persentase menunjukkan seberapa banyak ruang tong sampah yang sudah
            terisi berdasarkan pengukuran sensor HC-SR04.
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold">
            <Activity size={16} />
            Gas Metana
          </h3>

          <p className="mt-2 text-sm text-slate-600">
            MQ-4 digunakan untuk mendeteksi gas metana (CH4). Nilainya perlu
            dikalibrasi sebelum digunakan sebagai dasar penentuan batas bahaya.
          </p>
        </div>
      </div>
    </section>
  );
}
