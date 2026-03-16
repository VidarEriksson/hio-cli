#!/usr/bin/env node
import { Command } from "commander";
import { registerAuthCommands } from "./commands/auth.js";
import { registerBoardCommands } from "./commands/boards.js";
import { registerSetCommands } from "./commands/set.js";
import { getAliases } from "./config.js";

const program = new Command();

program
  .name("hio")
  .description("Hiarko CLI")
  .version("0.1.0");

registerAuthCommands(program);
registerBoardCommands(program);
registerSetCommands(program);

// Expand alias before parsing
const args = process.argv.slice(2);
const aliases = getAliases();
const expanded = aliases[args[0]];
const argv = expanded
  ? ["node", "hio", ...expanded.split(" "), ...args.slice(1)]
  : process.argv;

program.parse(argv);
