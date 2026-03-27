import { Command } from "commander";
import { createClient, handleError } from "../api.js";
import { saveCurrentBoardId, getCurrentBoardId, getCurrentBoardName } from "../config.js";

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
        const currentId = getCurrentBoardId();
        for (const b of data.boards) {
          const marker = b.id === currentId ? "* " : "  ";
          const scope = b.org ? `[org: ${b.org.name}]` : "[personal]";
          console.log(`${marker}${b.id} ${b.name} ${scope}`);
        }
      } catch (err) {
        handleError(err);
      }
    });

  program
    .command("switch <board>")
    .description("Switch to a board by ID")
    .action(async (board: string) => {
      const id = parseInt(board, 10);
      if (isNaN(id)) {
        console.error("Board ID must be a number.");
        process.exit(1);
      }
      try {
        const { data } = await createClient().get(`/boards/${id}`);
        saveCurrentBoardId(id, data.board.name);
        console.log(`Switched to board ${data.board.name}.`);
      } catch (err) {
        handleError(err);
      }
    });

  program
    .command("current")
    .description("Print the current board name (for shell prompt integration)")
    .action(() => {
      const name = getCurrentBoardName();
      if (name) {
        process.stdout.write(name);
      }
    });
}
