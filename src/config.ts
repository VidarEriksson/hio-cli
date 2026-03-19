import fs from "fs";
import path from "path";
import os from "os";

const CONFIG_DIR = path.join(os.homedir(), ".hio");
const CONFIG_FILE = path.join(CONFIG_DIR, "config.json");

interface Config {
  token?: string;
  refreshToken?: string;
  baseUrl?: string;
  aliases?: Record<string, string>;
  currentBoardId?: number;
  currentBoardName?: string;
}

function readConfig(): Config {
  if (!fs.existsSync(CONFIG_FILE)) {
    return {};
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

export function getRefreshToken(): string | undefined {
  return readConfig().refreshToken;
}

export function getBaseUrl(): string {
  const url = readConfig().baseUrl;
  if (!url) {
    console.error("No remote set. Run `hio set remote <url>` first.");
    process.exit(1);
  }
  return url;
}

export function saveTokens(accessToken: string, refreshToken: string): void {
  const config = readConfig();
  writeConfig({ ...config, token: accessToken, refreshToken });
}

export function saveToken(accessToken: string): void {
  const config = readConfig();
  writeConfig({ ...config, token: accessToken });
}

export function saveBaseUrl(url: string): void {
  const config = readConfig();
  writeConfig({ ...config, baseUrl: url });
}

export function getAliases(): Record<string, string> {
  return readConfig().aliases ?? {};
}

export function saveAlias(name: string, command: string): void {
  const config = readConfig();
  writeConfig({ ...config, aliases: { ...config.aliases, [name]: command } });
}

export function getCurrentBoardId(): number | undefined {
  return readConfig().currentBoardId;
}

export function saveCurrentBoardId(id: number, name: string): void {
  const config = readConfig();
  writeConfig({ ...config, currentBoardId: id, currentBoardName: name });
}

export function getCurrentBoardName(): string | undefined {
  return readConfig().currentBoardName;
}

export function clearTokens(): void {
  const config = readConfig();
  delete config.token;
  delete config.refreshToken;
  writeConfig(config);
}
