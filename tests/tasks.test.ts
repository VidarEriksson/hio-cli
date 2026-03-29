jest.mock("../src/api");
jest.mock("../src/config");
jest.mock("chalk", () => {
  const identity = (s: string) => s;
  identity.bold = identity;
  const cyan = { bold: identity };
  return { bold: identity, dim: identity, cyan };
});

import { Command } from "commander";
import * as api from "../src/api";
import * as config from "../src/config";
import { registerTaskCommands } from "../src/commands/tasks";

const mockGet = jest.fn();
const mockPost = jest.fn();
const mockClient = { get: mockGet, post: mockPost };

beforeEach(() => {
  (api.createClient as jest.Mock).mockReturnValue(mockClient);
  jest.spyOn(console, "log").mockImplementation(() => {});
  jest.spyOn(console, "error").mockImplementation(() => {});
  jest.spyOn(process, "exit").mockImplementation(() => { throw new Error("process.exit"); });
});

function makeProgram() {
  const program = new Command();
  program.exitOverride();
  registerTaskCommands(program);
  return program;
}

describe("hio task add", () => {
  it("exits with error when no board is selected", async () => {
    (config.getCurrentBoardId as jest.Mock).mockReturnValue(undefined);

    await expect(
      makeProgram().parseAsync(["task", "add", "-t", "My task"], { from: "user" })
    ).rejects.toThrow("process.exit");

    expect(console.error).toHaveBeenCalledWith("No board selected. Run `hio switch <id>` first.");
  });

  it("posts task to first column and prints confirmation", async () => {
    (config.getCurrentBoardId as jest.Mock).mockReturnValue(1);
    mockGet.mockResolvedValue({
      data: {
        board: {
          columns: [
            { id: 7, name: "Todo", tasks: [] },
            { id: 8, name: "Done", tasks: [] },
          ],
        },
      },
    });
    mockPost.mockResolvedValue({ data: { task: { id: 42, title: "My task" } } });

    await makeProgram().parseAsync(["task", "add", "-t", "My task"], { from: "user" });

    expect(mockGet).toHaveBeenCalledWith("/boards/1");
    expect(mockPost).toHaveBeenCalledWith("/columns/7/tasks", { title: "My task" });
    expect(console.log).toHaveBeenCalledWith('Task "My task" added to "Todo".');
  });

  it("exits with error when board has no columns", async () => {
    (config.getCurrentBoardId as jest.Mock).mockReturnValue(1);
    mockGet.mockResolvedValue({ data: { board: { columns: [] } } });

    await expect(
      makeProgram().parseAsync(["task", "add", "-t", "My task"], { from: "user" })
    ).rejects.toThrow("process.exit");

    expect(console.error).toHaveBeenCalledWith("Board has no columns.");
  });

  it("posts task to named column when -c is given", async () => {
    (config.getCurrentBoardId as jest.Mock).mockReturnValue(1);
    mockGet.mockResolvedValue({
      data: {
        board: {
          columns: [
            { id: 7, name: "Todo", tasks: [] },
            { id: 8, name: "In Progress", tasks: [] },
          ],
        },
      },
    });
    mockPost.mockResolvedValue({ data: { task: { id: 43, title: "My task" } } });

    await makeProgram().parseAsync(["task", "add", "-t", "My task", "-c", "In Progress"], { from: "user" });

    expect(mockPost).toHaveBeenCalledWith("/columns/8/tasks", { title: "My task" });
    expect(console.log).toHaveBeenCalledWith('Task "My task" added to "In Progress".');
  });

  it("exits with error when named column is not found", async () => {
    (config.getCurrentBoardId as jest.Mock).mockReturnValue(1);
    mockGet.mockResolvedValue({
      data: {
        board: {
          columns: [{ id: 7, name: "Todo", tasks: [] }],
        },
      },
    });

    await expect(
      makeProgram().parseAsync(["task", "add", "-t", "My task", "-c", "Nonexistent"], { from: "user" })
    ).rejects.toThrow("process.exit");

    expect(console.error).toHaveBeenCalledWith('Column "Nonexistent" not found.');
  });
});

describe("hio tasks", () => {
  it("exits with error when no board is selected", async () => {
    (config.getCurrentBoardId as jest.Mock).mockReturnValue(undefined);

    await expect(
      makeProgram().parseAsync(["tasks"], { from: "user" })
    ).rejects.toThrow("process.exit");

    expect(console.error).toHaveBeenCalledWith("No board selected. Run `hio switch <id>` first.");
  });

  it("prints tasks grouped by column", async () => {
    (config.getCurrentBoardId as jest.Mock).mockReturnValue(1);
    (config.getCurrentBoardName as jest.Mock).mockReturnValue("Design");
    mockGet.mockResolvedValue({
      data: {
        board: {
          name: "Design",
          columns: [
            {
              name: "Todo",
              tasks: [
                { id: 100, title: "Write docs", assignee: null },
                { id: 101, title: "Fix bug", assignee: { name: "vidar" } },
              ],
            },
            {
              name: "Done",
              tasks: [],
            },
          ],
        },
      },
    });

    await makeProgram().parseAsync(["tasks"], { from: "user" });

    expect(mockGet).toHaveBeenCalledWith("/boards/1");
    expect(console.log).toHaveBeenCalledWith("\nDesign");
    expect(console.log).toHaveBeenCalledWith("Todo");
    expect(console.log).toHaveBeenCalledWith("  #100 Write docs");
    expect(console.log).toHaveBeenCalledWith("  #101 Fix bug @vidar");
    expect(console.log).toHaveBeenCalledWith("Done");
    expect(console.log).toHaveBeenCalledWith("  (empty)");
  });

  it("calls handleError on request failure", async () => {
    (config.getCurrentBoardId as jest.Mock).mockReturnValue(1);
    mockGet.mockRejectedValue(new Error("500"));
    (api.handleError as unknown as jest.Mock).mockImplementation(() => { throw new Error("handled"); });

    await expect(
      makeProgram().parseAsync(["tasks"], { from: "user" })
    ).rejects.toThrow("handled");

    expect(api.handleError).toHaveBeenCalled();
  });
});
