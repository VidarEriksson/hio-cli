import axios from "axios";
import { getBaseUrl, getToken } from "./config.js";

export function createClient() {
  const token = getToken();
  return axios.create({
    baseURL: getBaseUrl(),
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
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
