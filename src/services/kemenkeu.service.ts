import axios from "axios";
import { isEqual } from "lodash";
import { redisService } from "@/services/redis-service";
import logger from "@/utils/Logger.utils";
import {
  AuthenticationError,
  ExternalServiceError,
  NotFoundError,
  TimeoutError,
} from "@/utils/errors";
import { appConfig } from "@/config/app.config";
import { ServiceKemenkeuConfig } from "@/config/serviceKemenkeu.config";
import { Keluarga, Pejabat, Profile, Profile2 } from "@/types/serviceKemenkeu";

const API_TIMEOUT = 5000;

export class KemenkeuService {
  private static token: string | null = null;
  private static tokenExpiration: number = 0;
  static async getAccessToken(): Promise<string> {
    const currentTime = Date.now() / 1000;
    if (this.token && currentTime < this.tokenExpiration) {
      return this.token;
    }
    try {
      const response = await axios.postForm(
        ServiceKemenkeuConfig.TOKEN_URI,
        {
          grant_type: ServiceKemenkeuConfig.GRANT_TYPE,
          client_id: ServiceKemenkeuConfig.CLIENT_ID,
          client_secret: ServiceKemenkeuConfig.CLIENT_SECRET,
          scope: ServiceKemenkeuConfig.SCOPE,
        },
        {
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
        }
      );

      this.token = response.data.access_token as string;
      this.tokenExpiration = currentTime + response.data.expires_in;
      return this.token;
    } catch (error: unknown) {
      throw new ExternalServiceError(
        "KemenkeuService",
        "Failed to get access token",
        error as Error
      );
    }
  }

  static async getProfil({ nip }: { nip: string }): Promise<Profile> {
    try {
      const cacheKey = `${appConfig.NAME}:KemenkeuService:Profil:${nip}`;
      const cachedProfil = await redisService.get<Profile>(cacheKey);
      if (cachedProfil) {
        return cachedProfil;
      }

      const response = await axios.get(
        `${ServiceKemenkeuConfig.BASE_URI}/hris/profil/Pegawai/GetByNip/${nip}`,
        {
          headers: {
            Authorization: `Bearer ${await this.getAccessToken()}`,
          },
          timeout: API_TIMEOUT,
        }
      );

      if (!response.data?.Data) {
        throw new ExternalServiceError("KemenkeuService", "Invalid Profil response format");
      }

      const profil = response.data.Data as Profile;

      await redisService.set(cacheKey, profil, 60 * 60);

      return profil;
    } catch (error) {
      if (
        error instanceof ExternalServiceError ||
        error instanceof TimeoutError ||
        error instanceof AuthenticationError
      ) {
        throw error;
      }

      if (axios.isAxiosError(error)) {
        if (error.code === "ECONNABORTED") {
          logger.error("Profil API timeout", { nip });
          throw new TimeoutError("Kemenkeu Profil Service");
        }
        if (error.response?.status === 404) {
          logger.warn("Profil not found", { nip });
          throw new NotFoundError(`Profile for NIP: ${nip}`);
        }
      }

      logger.error("Failed to get Profil from Kemenkeu", {
        nip,
        error: error instanceof Error ? error.message : String(error),
      });

      throw new ExternalServiceError("KemenkeuService", "Failed to get Profil");
    }
  }

  static async getKeluarga({ nip }: { nip: string }): Promise<Keluarga[]> {
    try {
      const cacheKey = `${appConfig.NAME}:KemenkeuService:Keluarga:${nip}`;
      const cachedKeluarga = await redisService.get<Keluarga[]>(cacheKey);
      if (cachedKeluarga) {
        return cachedKeluarga;
      }

      const response = await axios.get(
        `${ServiceKemenkeuConfig.BASE_URI}/hris/keluarga/Riwayat/GetKeluargaByNip/${nip}?limit=0`,
        {
          headers: {
            Authorization: `Bearer ${await this.getAccessToken()}`,
          },
          timeout: API_TIMEOUT,
        }
      );

      if (!response.data?.Data) {
        throw new ExternalServiceError("KemenkeuService", "Invalid Keluarga response format");
      }

      const keluarga = response.data.Data as Keluarga[];

      await redisService.set(cacheKey, keluarga, 60 * 60);

      return keluarga;
    } catch (error) {
      if (
        error instanceof ExternalServiceError ||
        error instanceof TimeoutError ||
        error instanceof AuthenticationError
      ) {
        throw error;
      }

      if (axios.isAxiosError(error) && error.code === "ECONNABORTED") {
        logger.error("Keluarga API timeout", { nip });
        throw new TimeoutError("Kemenkeu Keluarga Service");
      }

      logger.error("Failed to get Keluarga from Kemenkeu", {
        nip,
        error: error instanceof Error ? error.message : String(error),
      });

      throw new ExternalServiceError("KemenkeuService", "Failed to get Keluarga");
    }
  }

  static async getProfilHris2({ nip }: { nip: string }): Promise<Profile2> {
    try {
      const cacheKey = `${appConfig.NAME}:KemenkeuService:Profil2:${nip}`;
      const cachedProfil = await redisService.get<Profile2>(cacheKey);
      if (cachedProfil) {
        return cachedProfil;
      }

      const response = await axios.get(
        `${ServiceKemenkeuConfig.BASE_URI2}/HrisProfil/2.0/api/Profile/GetPegawai?nip=${nip}`,
        {
          headers: {
            Authorization: `Bearer ${await this.getAccessToken()}`,
          },
          timeout: API_TIMEOUT,
        }
      );

      if (!response.data?.data) {
        throw new ExternalServiceError("KemenkeuService", "Invalid Profil2 response format");
      }

      const profil = response.data.data as Profile2;

      await redisService.set(cacheKey, profil, 60 * 60);

      return profil;
    } catch (error) {
      if (
        error instanceof ExternalServiceError ||
        error instanceof TimeoutError ||
        error instanceof AuthenticationError
      ) {
        throw error;
      }

      if (axios.isAxiosError(error) && error.code === "ECONNABORTED") {
        logger.error("Profil2 API timeout", { nip });
        throw new TimeoutError("Kemenkeu Profil2 Service");
      }

      logger.error("Failed to get Profil2 from Kemenkeu", {
        nip,
        error: error instanceof Error ? error.message : String(error),
      });

      throw new ExternalServiceError("KemenkeuService", "Failed to get Profil");
    }
  }

  static async getDaftarPegawai({ kdsatker }: { kdsatker: string }): Promise<Profile[]> {
    try {
      const cacheKey = `${appConfig.NAME}:KemenkeuService:DaftarPegawai:${kdsatker}`;
      const cachedDaftarPegawai = await redisService.get<Profile[]>(cacheKey);
      if (cachedDaftarPegawai) {
        return cachedDaftarPegawai;
      }
      const response = await axios.get(
        `${ServiceKemenkeuConfig.BASE_URI}/hris/profil/pegawai/getByKodeSatker?kdSatker=${kdsatker}`,
        {
          headers: {
            Authorization: `Bearer ${await this.getAccessToken()}`,
          },
          timeout: API_TIMEOUT,
        }
      );

      if (!response.data?.Data) {
        throw new ExternalServiceError("KemenkeuService", "Invalid Profil response format");
      }

      const profil = response.data.Data as Profile[];

      await redisService.set(cacheKey, profil, 60 * 60);

      return profil;
    } catch (error) {
      if (
        error instanceof ExternalServiceError ||
        error instanceof TimeoutError ||
        error instanceof AuthenticationError
      ) {
        throw error;
      }

      if (axios.isAxiosError(error) && error.code === "ECONNABORTED") {
        logger.error("Daftar Pegawai API timeout", { kdsatker });
        throw new TimeoutError("Kemenkeu Daftar Pegawai Service");
      }

      logger.error("Failed to get Daftar Pegawai from Kemenkeu", {
        kdsatker,
        error: error instanceof Error ? error.message : String(error),
      });

      throw new ExternalServiceError("KemenkeuService", "Failed to get Profil");
    }
  }

  static async getPejabat({
    idJabatan,
    bypassCache = false,
  }: {
    idJabatan: string | number;
    bypassCache?: boolean;
  }): Promise<Pejabat> {
    try {
      const cacheKey = `${appConfig.NAME}:KemenkeuService:Pejabat:${idJabatan}`;
      if (!bypassCache) {
        const cachedPejabat = await redisService.get<Pejabat>(cacheKey);
        if (cachedPejabat) {
          return cachedPejabat;
        }
      }

      const response = await axios.get(
        `${ServiceKemenkeuConfig.BASE_URI}/hris2/profil/api/Profile/GetAllPegawai?Filters=JabatanHasIdJabatan==${idJabatan}`,
        {
          headers: {
            Authorization: `Bearer ${await this.getAccessToken()}`,
          },
          timeout: API_TIMEOUT,
        }
      );

      if (!response.data?.data) {
        throw new ExternalServiceError("KemenkeuService", "Invalid Pejabat response format");
      }

      const pejabat = response.data.data as Profile2[];

      if (!pejabat?.length) {
        throw new ExternalServiceError("KemenkeuService", "Invalid Pejabat response format");
      }

      // cek apakah tanggal selesai pada jabatan masih berlaku (jika undefinied berarti tidak ada batas waktu exp)
      // jika jika lebih dari 1 yg berlaku ambil yg tanggal mulainya lebih baru
      const now = new Date();
      const candidates: { profile: Profile2; jabatan: Profile2["jabatan"][number] }[] = [];

      for (const p of pejabat) {
        if (!p.jabatan) continue;
        for (const j of p.jabatan) {
          if (j.idJabatan.toString() === idJabatan.toString()) {
            const tanggalSelesai = j.tanggalSelesai ? new Date(j.tanggalSelesai) : null;
            const isActive = !tanggalSelesai || tanggalSelesai >= now;
            if (isActive) {
              candidates.push({ profile: p, jabatan: j });
            }
          }
        }
      }

      if (candidates.length === 0) {
        throw new NotFoundError(`Pejabat with idJabatan ${idJabatan}`);
      }

      // Sort candidates by tanggalMulai in descending order (newest first)
      candidates.sort((a, b) => {
        const dateA = new Date(a.jabatan.tanggalMulai).getTime();
        const dateB = new Date(b.jabatan.tanggalMulai).getTime();
        return dateB - dateA;
      });

      const chosen = candidates[0];

      let statusJabatan: "Definitif" | "Pelaksana Tugas" | "Pelaksana Harian" = "Definitif";
      const sj = chosen.jabatan.statusJabatan?.toLowerCase() || "";
      if (sj.includes("tugas") || sj.includes("plt")) {
        statusJabatan = "Pelaksana Tugas";
      } else if (sj.includes("harian") || sj.includes("plh")) {
        statusJabatan = "Pelaksana Harian";
      }

      const result: Pejabat = {
        kodeJabatan: idJabatan.toString(),
        nama: chosen.profile.nama,
        nip: chosen.profile.nip18,
        statusJabatan,
        namaJabatan: chosen.jabatan.namaJabatan,
        organisasi: chosen.jabatan.organisasi,
      };

      await redisService.set(cacheKey, result, 12 * 60 * 60); // 12 hours

      return result;
    } catch (error) {
      if (
        error instanceof ExternalServiceError ||
        error instanceof TimeoutError ||
        error instanceof AuthenticationError ||
        error instanceof NotFoundError
      ) {
        throw error;
      }

      if (axios.isAxiosError(error) && error.code === "ECONNABORTED") {
        logger.error("Pejabat API timeout", { idJabatan });
        throw new TimeoutError("Kemenkeu Pejabat Service");
      }

      logger.error("Failed to get Pejabat from Kemenkeu", {
        idJabatan,
        error: error instanceof Error ? error.message : String(error),
      });

      throw new ExternalServiceError("KemenkeuService", "Failed to get Pejabat");
    }
  }

  static async refreshPejabatCache(idJabatan: string | number): Promise<void> {
    try {
      const cacheKey = `${appConfig.NAME}:KemenkeuService:Pejabat:${idJabatan}`;
      const cachedPejabat = await redisService.get<Pejabat>(cacheKey);

      const freshPejabat = await this.getPejabat({ idJabatan, bypassCache: true });

      if (cachedPejabat) {
        const isChanged = !isEqual(cachedPejabat, freshPejabat);
        if (isChanged) {
          logger.info("Pejabat data changed, cache updated", {
            idJabatan,
            old: cachedPejabat,
            new: freshPejabat,
          });
        } else {
          logger.info("Pejabat cache refreshed, no changes detected", { idJabatan });
        }
      } else {
        logger.info("No existing pejabat cache found, initialized new cache entry", { idJabatan });
      }
    } catch (error) {
      logger.error("Failed to refresh Pejabat cache", {
        idJabatan,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }
}
