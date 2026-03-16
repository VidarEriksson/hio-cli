import { Command } from "commander";
import { saveBaseUrl } from "../config.js";

export function registerSetCommands(program: Command) {
  const set = program
    .command("set")
    .description("Update CLI settings");

  set
    .command("remote <url>")
    .description("Set the backend URL")
    .action((url: string) => {
      saveBaseUrl(url);
      console.log(`Remote set to ${url}`);
    });
}
