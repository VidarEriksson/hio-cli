import { Command } from "commander";
import chalk from "chalk";
import { createClient, handleError } from "../api.js";
import { getCurrentBoardId, getCurrentBoardName } from "../config.js";

export function registerTaskCommands(program: Command) {
  program
    .command("tasks")
    .description("List tasks in the current board")
    .action(async () => {
      const boardId = getCurrentBoardId();
      if (!boardId) {
        console.error("No board selected. Run `hio switch <id>` first.");
        process.exit(1);
      }
      try {
        const { data } = await createClient().get(`/boards/${boardId}`);
        const board = data.board;
        const name = getCurrentBoardName() ?? board.name;
        console.log("\n" + chalk.bold(name));
        console.log(chalk.dim("─".repeat(name.length)) + "\n");
        for (const column of board.columns) {
          console.log(chalk.cyan.bold(column.name));
          if (column.tasks.length === 0) {
            console.log(chalk.dim("  (empty)"));
          }
          for (const task of column.tasks) {
            const id = chalk.dim(`#${task.id}`);
            const assignee = task.assignee ? chalk.dim(` @${task.assignee.name}`) : "";
            console.log(`  ${id} ${task.title}${assignee}`);
          }
          console.log();
        }
      } catch (err) {
        handleError(err);
      }
    });
}
