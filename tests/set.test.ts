jest.mock("../src/config");

import { Command } from "commander";
import * as config from "../src/config";
import { registerSetCommands } from "../src/commands/set";

beforeEach(() => {
  jest.spyOn(console, "log").mockImplementation(() => {});
});

function makeProgram() {
  const program = new Command();
  program.exitOverride();
  registerSetCommands(program);
  return program;
}

// ─── set remote ──────────────────────────────────────────────────────────────

describe("hio set remote", () => {
  it("saves the url and prints confirmation", () => {
    makeProgram().parse(["set", "remote", "https://api.hiarko.com"], { from: "user" });

    expect(config.saveBaseUrl).toHaveBeenCalledWith("https://api.hiarko.com");
    expect(console.log).toHaveBeenCalledWith("Remote set to https://api.hiarko.com");
  });
});

// ─── alias ───────────────────────────────────────────────────────────────────

describe("hio alias", () => {
  it("saves alias and prints confirmation", () => {
    makeProgram().parse(["alias", "lb", "ls", "boards"], { from: "user" });

    expect(config.saveAlias).toHaveBeenCalledWith("lb", "ls boards");
    expect(console.log).toHaveBeenCalledWith("Alias set: lb = ls boards");
  });

  it("handles multi-word commands", () => {
    makeProgram().parse(["alias", "whoami", "me"], { from: "user" });

    expect(config.saveAlias).toHaveBeenCalledWith("whoami", "me");
  });
});

// ─── aliases ─────────────────────────────────────────────────────────────────

describe("hio aliases", () => {
  it("lists all aliases", () => {
    (config.getAliases as jest.Mock).mockReturnValue({ lb: "ls boards", w: "me" });

    makeProgram().parse(["aliases"], { from: "user" });

    expect(console.log).toHaveBeenCalledWith("lb = ls boards");
    expect(console.log).toHaveBeenCalledWith("w = me");
  });

  it("prints a message when no aliases are set", () => {
    (config.getAliases as jest.Mock).mockReturnValue({});

    makeProgram().parse(["aliases"], { from: "user" });

    expect(console.log).toHaveBeenCalledWith("No aliases set.");
  });
});
