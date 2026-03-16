import { Command } from "commander";
import { saveBaseUrl, saveAlias, getAliases } from "../config.js";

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

  program
    .command("alias <name> <command...>")
    .description("Create a shortcut for a command (e.g. hio alias lb ls boards)")
    .action((name: string, commandParts: string[]) => {
      const command = commandParts.join(" ");
      saveAlias(name, command);
      console.log(`Alias set: ${name} = ${command}`);
    });

  program
    .command("aliases")
    .description("List all aliases")
    .action(() => {
      const aliases = getAliases();
      const entries = Object.entries(aliases);
      if (entries.length === 0) {
        console.log("No aliases set.");
        return;
      }
      for (const [name, command] of entries) {
        console.log(`${name} = ${command}`);
      }
    });
}
