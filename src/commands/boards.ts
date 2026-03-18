import { Command } from "commander";
import { createClient, handleError } from "../api.js";

export function registerBoardCommands(program: Command) {
  program
    .command("boards")
    .description("List boards")
    .action(async () => {
      try {
        const { data } = await createClient().get("/boards");
        if (data.boards.length === 0) {
          console.log("No boards found.");
          return;
        }
        for (const b of data.boards) {
          console.log(`[${b.id}] ${b.name}`);
        }
      } catch (err) {
        handleError(err);
      }
    });
}
