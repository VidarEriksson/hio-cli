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

describe("hio set remote", () => {
  it("saves the url and prints confirmation", () => {
    makeProgram().parse(["set", "remote", "https://api.hiarko.com"], { from: "user" });

    expect(config.saveBaseUrl).toHaveBeenCalledWith("https://api.hiarko.com");
    expect(console.log).toHaveBeenCalledWith("Remote set to https://api.hiarko.com");
  });
});
