import fs from "fs";
import path from "path";
import os from "os";

const CONFIG_DIR = path.join(os.homedir(), ".hio");
const CONFIG_FILE = path.join(CONFIG_DIR, "config.json");

interface Config {
  token?: string;
  baseUrl: string;
}

function readConfig(): Config {
  if (!fs.existsSync(CONFIG_FILE)) {
    return { baseUrl: "http://localhost:3000" };
  }
  return JSON.parse(fs.readFileSync(CONFIG_FILE, "utf-8"));
}

function writeConfig(config: Config): void {
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

export function getToken(): string | undefined {
  return readConfig().token;
}

export function getBaseUrl(): string {
  return readConfig().baseUrl;
}

export function saveToken(token: string): void {
  const config = readConfig();
  writeConfig({ ...config, token });
}

export function clearToken(): void {
  const config = readConfig();
  delete config.token;
  writeConfig(config);
}
