jest.mock("../src/api");
jest.mock("../src/config");

import { Command } from "commander";
import * as api from "../src/api";
import * as config from "../src/config";
import { registerBoardCommands } from "../src/commands/boards";

const mockGet = jest.fn();
const mockClient = { get: mockGet };

beforeEach(() => {
  (api.createClient as jest.Mock).mockReturnValue(mockClient);
  jest.spyOn(console, "log").mockImplementation(() => {});
  jest.spyOn(console, "error").mockImplementation(() => {});
  jest.spyOn(process, "exit").mockImplementation(() => { throw new Error("process.exit"); });
});

function makeProgram() {
  const program = new Command();
  program.exitOverride();
  registerBoardCommands(program);
  return program;
}

describe("hio boards", () => {
  it("prints each board on its own line", async () => {
    (config.getCurrentBoardId as jest.Mock).mockReturnValue(undefined);
    mockGet.mockResolvedValue({
      data: {
        boards: [
          { id: 1, name: "Design", org: null },
          { id: 2, name: "Backend", org: { name: "Acme" } },
        ],
      },
    });

    await makeProgram().parseAsync(["boards"], { from: "user" });

    expect(mockGet).toHaveBeenCalledWith("/boards");
    expect(console.log).toHaveBeenCalledWith("  1 Design [personal]");
    expect(console.log).toHaveBeenCalledWith("  2 Backend [org: Acme]");
  });

  it("marks the currently selected board", async () => {
    (config.getCurrentBoardId as jest.Mock).mockReturnValue(2);
    mockGet.mockResolvedValue({
      data: {
        boards: [
          { id: 1, name: "Design", org: null },
          { id: 2, name: "Backend", org: null },
        ],
      },
    });

    await makeProgram().parseAsync(["boards"], { from: "user" });

    expect(console.log).toHaveBeenCalledWith("  1 Design [personal]");
    expect(console.log).toHaveBeenCalledWith("* 2 Backend [personal]");
  });

  it("prints a message when there are no boards", async () => {
    mockGet.mockResolvedValue({ data: { boards: [] } });

    await makeProgram().parseAsync(["boards"], { from: "user" });

    expect(console.log).toHaveBeenCalledWith("No boards found.");
  });

  it("calls handleError on request failure", async () => {
    mockGet.mockRejectedValue(new Error("401"));
    (api.handleError as unknown as jest.Mock).mockImplementation(() => { throw new Error("handled"); });

    await expect(
      makeProgram().parseAsync(["boards"], { from: "user" })
    ).rejects.toThrow("handled");

    expect(api.handleError).toHaveBeenCalled();
  });
});

describe("hio switch", () => {
  it("saves the board ID and name, prints confirmation", async () => {
    mockGet.mockResolvedValue({ data: { board: { name: "Design" } } });
    const mockSave = config.saveCurrentBoardId as jest.Mock;

    await makeProgram().parseAsync(["switch", "3"], { from: "user" });

    expect(mockGet).toHaveBeenCalledWith("/boards/3");
    expect(mockSave).toHaveBeenCalledWith(3, "Design");
    expect(console.log).toHaveBeenCalledWith("Switched to board Design.");
  });

  it("exits with error when board ID is not a number", async () => {
    await expect(
      makeProgram().parseAsync(["switch", "abc"], { from: "user" })
    ).rejects.toThrow("process.exit");

    expect(console.error).toHaveBeenCalledWith("Board ID must be a number.");
  });

  it("calls handleError on request failure", async () => {
    mockGet.mockRejectedValue(new Error("404"));
    (api.handleError as unknown as jest.Mock).mockImplementation(() => { throw new Error("handled"); });

    await expect(
      makeProgram().parseAsync(["switch", "99"], { from: "user" })
    ).rejects.toThrow("handled");

    expect(api.handleError).toHaveBeenCalled();
  });
});

describe("hio current", () => {
  it("prints the current board name", async () => {
    (config.getCurrentBoardName as jest.Mock).mockReturnValue("Design");
    jest.spyOn(process.stdout, "write").mockImplementation(() => true);

    await makeProgram().parseAsync(["current"], { from: "user" });

    expect(process.stdout.write).toHaveBeenCalledWith("Design");
  });

  it("prints nothing when no board is selected", async () => {
    (config.getCurrentBoardName as jest.Mock).mockReturnValue(undefined);
    jest.spyOn(process.stdout, "write").mockImplementation(() => true);

    await makeProgram().parseAsync(["current"], { from: "user" });

    expect(process.stdout.write).not.toHaveBeenCalled();
  });
});
