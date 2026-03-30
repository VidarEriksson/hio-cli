import { Command } from "commander";
import chalk from "chalk";
import { createClient, handleError } from "../api.js";

type ViewEntry = {
  id: number;
  name: string;
  config: any;
  orgId: number;
  orgName: string;
};

async function fetchAllViews(): Promise<ViewEntry[]> {
  const client = createClient();
  const { data: orgsData } = await client.get("/orgs");
  const orgs: { id: number; name: string }[] = orgsData.orgs;

  const results = await Promise.all(
    orgs.map(async (org) => {
      try {
        const { data } = await client.get(`/orgs/${org.id}/views`);
        return (data.views as any[]).map((v) => ({
          ...v,
          orgId: org.id,
          orgName: org.name,
        }));
      } catch {
        return [];
      }
    })
  );

  return results.flat();
}

export function registerViewCommands(program: Command) {
  program
    .command("views")
    .description("List all views across your organizations")
    .action(async () => {
      try {
        const views = await fetchAllViews();
        if (views.length === 0) {
          console.log("No views found.");
          return;
        }
        for (const v of views) {
          const cfg = v.config ?? {};
          const parts: string[] = [];
          if (cfg.columnNames?.length) parts.push(cfg.columnNames.join(", "));
          if (cfg.groupBy) parts.push(`grouped by ${cfg.groupBy}`);
          const summary = parts.length ? chalk.dim(` — ${parts.join(" · ")}`) : "";
          console.log(`  ${chalk.bold(v.name)}${summary} ${chalk.dim(`[${v.orgName}]`)}`);
        }
      } catch (err) {
        handleError(err);
      }
    });

  program
    .command("view <name>")
    .description("Show tasks in a view by name")
    .action(async (name: string) => {
      try {
        const views = await fetchAllViews();

        // Case-insensitive exact match first, then substring
        const needle = name.toLowerCase();
        let match = views.find((v) => v.name.toLowerCase() === needle);
        if (!match) match = views.find((v) => v.name.toLowerCase().includes(needle));

        if (!match) {
          console.error(`View "${name}" not found. Run \`hio views\` to see available views.`);
          process.exit(1);
        }

        const { data } = await createClient().get(`/orgs/${match.orgId}/views/${match.id}/tasks`);

        // Header
        console.log("\n" + chalk.bold(match.name));
        console.log(chalk.dim("─".repeat(match.name.length)) + "\n");

        if (data.groupBy) {
          // Grouped output
          for (const group of data.groups) {
            const count = chalk.dim(`(${group.tasks.length})`);
            console.log(chalk.cyan.bold(group.label) + " " + count);
            if (group.tasks.length === 0) {
              console.log(chalk.dim("  (no tasks)"));
            } else {
              for (const task of group.tasks) {
                renderTask(task, { showAssignee: data.groupBy !== "assignee", showBoard: true });
              }
            }
            console.log();
          }
        } else {
          // Flat list
          if (data.tasks.length === 0) {
            console.log(chalk.dim("  No tasks match this view."));
          } else {
            for (const task of data.tasks) {
              renderTask(task, { showAssignee: true, showBoard: true });
            }
          }
          console.log();
        }
      } catch (err) {
        handleError(err);
      }
    });
}

function renderTask(task: any, opts: { showAssignee: boolean; showBoard: boolean }) {
  const id = chalk.dim(`#${task.id}`);
  const assignee = opts.showAssignee && task.assignee
    ? chalk.dim(` @${task.assignee.name ?? task.assignee.email}`)
    : "";
  const meta: string[] = [task.column.name];
  if (opts.showBoard) meta.push(task.board.name);
  const metaStr = chalk.dim(` [${meta.join(" · ")}]`);
  console.log(`  ${id} ${task.title}${assignee}${metaStr}`);
}
