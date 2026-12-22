import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from '@tanstack/react-router';
import { ArrowLeft, Calculator, CheckCircle2, Info, Users, Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';

type ZakatTab = 'fitrah' | 'mal';

const formatRupiah = (amount: number): string =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Math.max(0, Math.round(amount)));

export function ZakatPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<ZakatTab>('fitrah');

  // Zakat Fitrah state
  const [jumlahJiwa, setJumlahJiwa] = useState(1);
  const [hargaBerasKg, setHargaBerasKg] = useState(15000);
  const BERAS_PER_JIWA_KG = 2.5;

  // Zakat Mal state
  const [tabungan, setTabungan] = useState(0);
  const [emasGram, setEmasGram] = useState(0);
  const [investasi, setInvestasi] = useState(0);
  const [hutang, setHutang] = useState(0);
  const [hargaEmasGram, setHargaEmasGram] = useState(1500000);
  const NISAB_GRAM = 85;

  const fitrahResult = useMemo(() => {
    const totalBerasKg = jumlahJiwa * BERAS_PER_JIWA_KG;
    const totalUang = totalBerasKg * hargaBerasKg;
    return { totalBerasKg, totalUang };
  }, [jumlahJiwa, hargaBerasKg]);

  const malResult = useMemo(() => {
    const nilaiEmas = emasGram * hargaEmasGram;
    const totalHarta = tabungan + nilaiEmas + investasi;
    const hartaBersih = Math.max(0, totalHarta - hutang);
    const nisab = NISAB_GRAM * hargaEmasGram;
    const wajibZakat = hartaBersih >= nisab;
    const jumlahZakat = wajibZakat ? hartaBersih * 0.025 : 0;
    return { nilaiEmas, totalHarta, hartaBersih, nisab, wajibZakat, jumlahZakat };
  }, [tabungan, emasGram, investasi, hutang, hargaEmasGram]);

  return (
    <div className="pb-24 min-h-screen bg-stone-50 dark:bg-gray-950">
      {/* Header */}
      <div className="bg-linear-to-br from-emerald-600 to-teal-800 dark:from-emerald-800 dark:to-gray-950 rounded-b-4xl px-5 pt-8 pb-8">
        <div className="flex items-center gap-3 mb-5">
          <button
            onClick={() => navigate({ to: '/' })}
            className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center text-white active:scale-95 transition-transform"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <Calculator className="w-5 h-5" />
              Kalkulator Zakat
            </h1>
            <p className="text-emerald-100 text-xs">Hitung zakat fitrah &amp; zakat mal (offline)</p>
          </div>
        </div>

        {/* Segmented tabs */}
        <div className="grid grid-cols-2 gap-2 bg-black/15 p-1 rounded-2xl">
          {[
            { id: 'fitrah' as const, label: 'Zakat Fitrah', icon: Users },
            { id: 'mal' as const, label: 'Zakat Mal', icon: Wallet },
          ].map((item) => {
            const active = tab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={cn(
                  'flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all',
                  active
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-emerald-100 hover:bg-white/10'
                )}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-5 mt-6 space-y-5">
        {tab === 'fitrah' ? (
          <motion.div
            key="fitrah"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 border border-gray-100 dark:border-gray-800 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Jumlah Jiwa (Tanggungan)
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setJumlahJiwa((n) => Math.max(1, n - 1))}
                    className="w-11 h-11 rounded-xl bg-gray-100 dark:bg-gray-800 text-lg font-bold text-gray-700 dark:text-gray-200"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={1}
                    value={jumlahJiwa}
                    onChange={(e) => setJumlahJiwa(Math.max(1, Number(e.target.value) || 1))}
                    className="flex-1 text-center py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 text-lg font-bold text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setJumlahJiwa((n) => n + 1)}
                    className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-lg font-bold text-emerald-700 dark:text-emerald-300"
                  >
                    +
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Harga Beras per Kg (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={hargaBerasKg}
                  onChange={(e) => setHargaBerasKg(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-xs text-gray-500 mt-1.5">
                  Takaran standar: {BERAS_PER_JIWA_KG} kg beras per jiwa (setara ~3,5 liter).
                </p>
              </div>
            </div>

            <div className="bg-linear-to-br from-emerald-500 to-teal-600 rounded-3xl p-5 text-white shadow-lg">
              <p className="text-xs uppercase tracking-wider text-emerald-100 font-semibold mb-1">
                Total Zakat Fitrah
              </p>
              <p className="text-3xl font-bold tabular-nums">{formatRupiah(fitrahResult.totalUang)}</p>
              <div className="mt-3 pt-3 border-t border-white/20 flex items-center justify-between text-sm">
                <span className="text-emerald-100">Atau dalam bentuk beras:</span>
                <span className="font-bold">{fitrahResult.totalBerasKg.toLocaleString('id-ID')} kg</span>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="mal"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 border border-gray-100 dark:border-gray-800 space-y-4">
              <NumberField label="Uang Tunai & Tabungan (Rp)" value={tabungan} onChange={setTabungan} />
              <NumberField label="Investasi / Saham / Reksa Dana (Rp)" value={investasi} onChange={setInvestasi} />
              <NumberField label="Emas yang Dimiliki (gram)" value={emasGram} onChange={setEmasGram} step={1} />
              <NumberField label="Harga Emas per Gram (Rp)" value={hargaEmasGram} onChange={setHargaEmasGram} step={10000} />
              <NumberField label="Hutang Jatuh Tempo (Rp)" value={hutang} onChange={setHutang} />
            </div>

            <div
              className={cn(
                'rounded-3xl p-5 shadow-lg border',
                malResult.wajibZakat
                  ? 'bg-linear-to-br from-emerald-500 to-teal-600 text-white border-transparent'
                  : 'bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 border-gray-200 dark:border-gray-800'
              )}
            >
              <div className="flex items-center gap-2 mb-2">
                {malResult.wajibZakat ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-100" />
                ) : (
                  <Info className="w-5 h-5 text-amber-500" />
                )}
                <span className={cn('text-xs font-bold uppercase tracking-wider', malResult.wajibZakat ? 'text-emerald-100' : 'text-amber-600 dark:text-amber-400')}>
                  {malResult.wajibZakat ? 'Wajib Zakat (Sudah Mencapai Nisab)' : 'Belum Wajib Zakat'}
                </span>
              </div>

              <p className="text-3xl font-bold tabular-nums">{formatRupiah(malResult.jumlahZakat)}</p>
              <p className={cn('text-xs mt-1', malResult.wajibZakat ? 'text-emerald-100' : 'text-gray-500')}>
                2,5% dari harta bersih jika sudah mencapai haul (1 tahun)
              </p>

              <div className={cn('mt-4 pt-3 border-t space-y-1.5 text-xs', malResult.wajibZakat ? 'border-white/20 text-emerald-50' : 'border-gray-100 dark:border-gray-800 text-gray-600 dark:text-gray-400')}>
                <div className="flex justify-between">
                  <span>Total Harta Bersih</span>
                  <span className="font-semibold">{formatRupiah(malResult.hartaBersih)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Nisab ({NISAB_GRAM} gr emas)</span>
                  <span className="font-semibold">{formatRupiah(malResult.nisab)}</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        <div className="bg-amber-50 dark:bg-amber-950/30 rounded-2xl p-4 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
          Perhitungan ini bersifat estimasi. Sesuaikan harga beras/emas terkini di daerah Anda atau konsultasikan dengan lembaga amil zakat terpercaya (BAZNAS/LAZ).
        </div>
      </div>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  step = 100000,
}: {
  label: string;
  value: number;
  onChange: (val: number) => void;
  step?: number;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
        {label}
      </label>
      <input
        type="number"
        min={0}
        step={step}
        value={value === 0 ? '' : value}
        placeholder="0"
        onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
        className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
      />
    </div>
  );
}
