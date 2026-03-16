import { getAliases } from "./config.js";

export function expandAlias(argv: string[]): string[] {
  const args = argv.slice(2);
  const aliases = getAliases();
  const expanded = aliases[args[0]];
  if (!expanded) return argv;
  return ["node", "hio", ...expanded.split(" "), ...args.slice(1)];
}
