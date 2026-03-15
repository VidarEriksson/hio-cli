import axios from "axios";
import { getBaseUrl, getToken, getRefreshToken, saveToken, clearTokens } from "./config.js";

export function createClient() {
  const instance = axios.create({
    baseURL: getBaseUrl(),
    headers: { Authorization: `Bearer ${getToken()}` },
  });

  instance.interceptors.response.use(
    (res) => res,
    async (err) => {
      if (err.response?.status !== 401) return Promise.reject(err);

      const refreshToken = getRefreshToken();
      if (!refreshToken) return Promise.reject(err);

      try {
        const { data } = await axios.post(`${getBaseUrl()}/auth/refresh`, { refreshToken });
        saveToken(data.accessToken);
        err.config.headers["Authorization"] = `Bearer ${data.accessToken}`;
        return axios(err.config);
      } catch {
        clearTokens();
        console.error("Session expired. Please run `hio login` again.");
        process.exit(1);
      }
    }
  );

  return instance;
}

export function handleError(err: unknown): never {
  if (axios.isAxiosError(err)) {
    const msg = err.response?.data?.message ?? err.response?.data ?? err.message;
    console.error(`Error: ${msg}`);
  } else {
    console.error("Unexpected error:", err);
  }
  process.exit(1);
}
