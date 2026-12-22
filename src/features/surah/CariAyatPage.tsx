import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from '@tanstack/react-router';
import { ArrowLeft, Search, X, Loader2, BookOpen } from 'lucide-react';
import { quranApi, type AyatSearchMatch } from '@/services/api';

function HighlightText({ text, query }: { text: string; query: string }) {
  const trimmed = query.trim();
  if (!trimmed) return <>{text}</>;
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === trimmed.toLowerCase() ? (
          <mark
            key={i}
            className="bg-amber-200 dark:bg-amber-700/60 text-gray-900 dark:text-amber-50 rounded px-0.5"
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

export function CariAyatPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [results, setResults] = useState<AyatSearchMatch[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setError('Masukkan minimal 3 karakter kata kunci.');
      return;
    }

    setLoading(true);
    setError(null);
    setHasSearched(true);
    setSubmittedQuery(trimmed);

    try {
      const data = await quranApi.searchAyat(trimmed);
      setTotalCount(data.count);
      setResults(data.matches.slice(0, 50));
    } catch {
      setError('Gagal mencari ayat. Periksa koneksi internet lalu coba lagi.');
      setResults([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pb-24 min-h-screen bg-stone-50 dark:bg-gray-950">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-white/85 dark:bg-gray-950/90 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-800/50 px-5 pt-6 pb-4">
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={() => navigate({ to: '/surah' })}
            className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-700 dark:text-gray-200 active:scale-95 transition-transform"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Cari Ayat</h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Pencarian terjemahan lintas 114 surah
            </p>
          </div>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Contoh: sabar, puasa, syukur..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center"
              >
                <X className="w-3 h-3 text-gray-600 dark:text-gray-300" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white text-sm font-semibold shrink-0 transition-colors"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Cari'}
          </button>
        </form>

        {/* Quick suggestions */}
        {!hasSearched && (
          <div className="flex items-center gap-1.5 mt-3 overflow-x-auto hide-scrollbar">
            {['puasa', 'sabar', 'syukur', 'taqwa', 'rezeki'].map((word) => (
              <button
                key={word}
                type="button"
                onClick={() => {
                  setQuery(word);
                }}
                className="text-xs px-3 py-1 rounded-full bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 font-medium shrink-0"
              >
                {word}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results */}
      <div className="px-5 mt-4 space-y-3">
        {error && (
          <div className="rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 p-4 text-sm text-red-700 dark:text-red-300 text-center">
            {error}
          </div>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-12 gap-2 text-gray-500">
            <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
            <p className="text-sm">Mencari di 6.236 ayat...</p>
          </div>
        )}

        {!loading && !error && hasSearched && results.length === 0 && (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p className="text-sm font-medium">Tidak ada ayat untuk "{submittedQuery}"</p>
            <p className="text-xs mt-1">Coba kata kunci lain dalam Bahasa Indonesia.</p>
          </div>
        )}

        {!loading && results.length > 0 && (
          <>
            <p className="text-xs text-gray-500 dark:text-gray-400 px-1">
              Ditemukan <strong className="text-gray-800 dark:text-gray-200">{totalCount}</strong> ayat
              {totalCount > results.length ? ` (menampilkan ${results.length} pertama)` : ''}
            </p>
            {results.map((match, idx) => (
              <motion.button
                key={`${match.surah.number}-${match.numberInSurah}-${idx}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.02, 0.3) }}
                whileTap={{ scale: 0.98 }}
                onClick={() =>
                  navigate({
                    to: '/surah/$surahId',
                    params: { surahId: String(match.surah.number) },
                    search: { ayat: match.numberInSurah },
                  })
                }
                className="w-full text-left bg-white dark:bg-gray-900 rounded-2xl p-4 border border-gray-100 dark:border-gray-800 hover:border-primary-200 dark:hover:border-gray-700 transition-all"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-primary-700 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/50 px-2.5 py-1 rounded-full">
                    {match.surah.englishName} • Ayat {match.numberInSurah}
                  </span>
                  <span className="arabic-text text-sm text-gray-500 dark:text-gray-400">
                    {match.surah.name}
                  </span>
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                  <HighlightText text={match.text} query={submittedQuery} />
                </p>
              </motion.button>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
