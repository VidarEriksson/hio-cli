jest.mock("../src/api");
jest.mock("../src/config");

import { Command } from "commander";
import * as api from "../src/api";
import { registerBoardCommands } from "../src/commands/boards";

const mockGet = jest.fn();
const mockClient = { get: mockGet };

beforeEach(() => {
  (api.createClient as jest.Mock).mockReturnValue(mockClient);
  jest.spyOn(console, "log").mockImplementation(() => {});
  jest.spyOn(process, "exit").mockImplementation(() => { throw new Error("process.exit"); });
});

function makeProgram() {
  const program = new Command();
  program.exitOverride();
  registerBoardCommands(program);
  return program;
}

describe("hio boards ls", () => {
  it("prints each board on its own line", async () => {
    mockGet.mockResolvedValue({
      data: {
        boards: [
          { id: 1, name: "Design" },
          { id: 2, name: "Backend" },
        ],
      },
    });

    await makeProgram().parseAsync(["ls", "boards"], { from: "user" });

    expect(mockGet).toHaveBeenCalledWith("/boards");
    expect(console.log).toHaveBeenCalledWith("[1] Design");
    expect(console.log).toHaveBeenCalledWith("[2] Backend");
  });

  it("prints a message when there are no boards", async () => {
    mockGet.mockResolvedValue({ data: { boards: [] } });

    await makeProgram().parseAsync(["ls", "boards"], { from: "user" });

    expect(console.log).toHaveBeenCalledWith("No boards found.");
  });

  it("calls handleError on request failure", async () => {
    mockGet.mockRejectedValue(new Error("401"));
    (api.handleError as unknown as jest.Mock).mockImplementation(() => { throw new Error("handled"); });

    await expect(
      makeProgram().parseAsync(["ls", "boards"], { from: "user" })
    ).rejects.toThrow("handled");

    expect(api.handleError).toHaveBeenCalled();
  });
});
