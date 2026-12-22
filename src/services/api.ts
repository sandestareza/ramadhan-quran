import axios from 'axios';
import type { ApiResponse, Surah, SurahDetail, TafsirData, Doa, DoaApiResponse, JadwalSholatResponse, JuzDetail, JuzApiResponse } from '@/types';
import { getSurahOffline } from '@/lib/offline-quran';

export interface AyatSearchMatch {
  number: number;
  text: string;
  numberInSurah: number;
  surah: {
    number: number;
    name: string;
    englishName: string;
  };
}

export interface AyatSearchResponse {
  count: number;
  matches: AyatSearchMatch[];
}

const api = axios.create({
  baseURL: 'https://equran.id/api/v2',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.message);
    return Promise.reject(error);
  }
);

export const quranApi = {
  // Get all surahs
  getSurahList: async (): Promise<Surah[]> => {
    const { data } = await api.get<ApiResponse<Surah[]>>('/surat');
    return data.data;
  },

  // Get surah detail with ayat (fallback to IndexedDB offline cache when network fails)
  getSurahDetail: async (nomor: number): Promise<SurahDetail> => {
    try {
      const { data } = await api.get<ApiResponse<SurahDetail>>(`/surat/${nomor}`);
      return data.data;
    } catch (error) {
      const cached = await getSurahOffline(nomor);
      if (cached) return cached;
      throw error;
    }
  },

  // Search ayat translation across all 114 surahs via alquran.cloud
  searchAyat: async (query: string): Promise<AyatSearchResponse> => {
    const encoded = encodeURIComponent(query.trim());
    const { data } = await axios.get<{
      code: number;
      status: string;
      data: AyatSearchResponse;
    }>(`https://api.alquran.cloud/v1/search/${encoded}/all/id.indonesian`, {
      timeout: 15000,
    });
    return data.data ?? { count: 0, matches: [] };
  },

  // Get tafsir for a surah
  getTafsir: async (nomor: number): Promise<TafsirData> => {
    const { data } = await api.get<ApiResponse<TafsirData>>(`/tafsir/${nomor}`);
    return data.data;
  },

  // Get all doa
  getDoaList: async (): Promise<Doa[]> => {
    const { data } = await axios.get<DoaApiResponse>('https://equran.id/api/doa');
    return data.data;
  },

  // Shalat - Get province list
  getProvinsiList: async (): Promise<string[]> => {
    const { data } = await api.get<ApiResponse<string[]>>('/shalat/provinsi');
    return data.data;
  },

  // Shalat - Get kabupaten/kota list
  getKabKotaList: async (provinsi: string): Promise<string[]> => {
    const { data } = await api.post<ApiResponse<string[]>>('/shalat/kabkota', { provinsi });
    return data.data;
  },

  // Shalat - Get monthly schedule
  getJadwalSholat: async (provinsi: string, kabkota: string, bulan: number, tahun: number): Promise<JadwalSholatResponse> => {
    const { data } = await api.post<ApiResponse<JadwalSholatResponse>>('/shalat', { provinsi, kabkota, bulan, tahun });
    return data.data;
  },

  // Get Juz Detail from api.alquran.cloud
  getJuzDetail: async (juz: number): Promise<JuzDetail> => {
    const { data } = await axios.get<JuzApiResponse>(`https://api.alquran.cloud/v1/juz/${juz}/quran-uthmani`);
    return data.data;
  },
};

export default api;

