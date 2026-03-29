import { Command } from "commander";
import chalk from "chalk";
import { createClient, handleError } from "../api.js";
import { getCurrentBoardId, getCurrentBoardName } from "../config.js";

export function registerTaskCommands(program: Command) {
  const taskCmd = program.command("task").description("Manage tasks");
  taskCmd
    .command("add")
    .description("Add a task to the current board")
    .requiredOption("-t, --title <title>", "Task title")
    .option("-c, --column <name>", "Column to add the task to (defaults to first column)")
    .action(async (opts) => {
      const boardId = getCurrentBoardId();
      if (!boardId) {
        console.error("No board selected. Run `hio switch <id>` first.");
        process.exit(1);
      }
      let column: any;
      let columnNotFound = false;
      try {
        const { data } = await createClient().get(`/boards/${boardId}`);
        const columns = data.board.columns;
        if (opts.column) {
          column = columns.find((c: any) => c.name.toLowerCase() === opts.column.toLowerCase());
          if (!column) columnNotFound = true;
        } else {
          column = columns[0];
        }
      } catch (err) {
        handleError(err);
        return;
      }
      if (columnNotFound) {
        console.error(`Column "${opts.column}" not found.`);
        process.exit(1);
      }
      if (!column) {
        console.error("Board has no columns.");
        process.exit(1);
      }
      try {
        await createClient().post(`/columns/${column.id}/tasks`, { title: opts.title });
        console.log(`Task "${opts.title}" added to "${column.name}".`);
      } catch (err) {
        handleError(err);
      }
    });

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
