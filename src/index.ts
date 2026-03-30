#!/usr/bin/env node
import { Command } from "commander";
import { registerAuthCommands } from "./commands/auth.js";
import { registerBoardCommands } from "./commands/boards.js";
import { registerTaskCommands } from "./commands/tasks.js";
import { registerSetCommands } from "./commands/set.js";
import { registerViewCommands } from "./commands/views.js";
import { expandAlias } from "./expandAlias.js";

const program = new Command();

program
  .name("hio")
  .description("Hiarko CLI")
  .version("0.1.0");

registerAuthCommands(program);
registerBoardCommands(program);
registerTaskCommands(program);
registerSetCommands(program);
registerViewCommands(program);

program.parse(expandAlias(process.argv));
