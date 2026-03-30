jest.mock("../src/api");

import { Command } from "commander";
import * as api from "../src/api";
import { registerViewCommands } from "../src/commands/views";

const mockGet = jest.fn();
const mockClient = { get: mockGet };

beforeEach(() => {
  jest.resetAllMocks();
  (api.createClient as jest.Mock).mockReturnValue(mockClient);
  jest.spyOn(console, "log").mockImplementation(() => {});
  jest.spyOn(console, "error").mockImplementation(() => {});
  jest.spyOn(process, "exit").mockImplementation(() => { throw new Error("process.exit"); });
});

function makeProgram() {
  const program = new Command();
  program.exitOverride();
  registerViewCommands(program);
  return program;
}

const orgs = [
  { id: 1, name: "Acme" },
  { id: 2, name: "Beta" },
];

function mockOrgsAndViews(viewsByOrg: Record<number, any[]>) {
  mockGet.mockImplementation((path: string) => {
    if (path === "/orgs") return Promise.resolve({ data: { orgs } });
    const m = path.match(/^\/orgs\/(\d+)\/views$/);
    if (m) {
      const id = Number(m[1]);
      return Promise.resolve({ data: { views: viewsByOrg[id] ?? [] } });
    }
    return Promise.reject(new Error(`unexpected GET ${path}`));
  });
}

// ─── hio views ───────────────────────────────────────────────────────────────

describe("hio views", () => {
  it("lists views from all orgs", async () => {
    mockOrgsAndViews({
      1: [{ id: 10, name: "My View", config: {} }],
      2: [{ id: 20, name: "Sprint", config: { groupBy: "assignee" } }],
    });

    await makeProgram().parseAsync(["views"], { from: "user" });

    const logged = (console.log as jest.Mock).mock.calls.map((c) => c[0]).filter(Boolean);
    expect(logged.some((l) => l.includes("My View"))).toBe(true);
    expect(logged.some((l) => l.includes("Sprint"))).toBe(true);
  });

  it("shows column names in summary when present", async () => {
    mockOrgsAndViews({
      1: [{ id: 10, name: "In Progress", config: { columnNames: ["In Progress", "Review"] } }],
      2: [],
    });

    await makeProgram().parseAsync(["views"], { from: "user" });

    const logged = (console.log as jest.Mock).mock.calls.map((c) => c[0]).filter(Boolean);
    expect(logged.some((l) => l.includes("In Progress") && l.includes("Review"))).toBe(true);
  });

  it("shows groupBy in summary when present", async () => {
    mockOrgsAndViews({
      1: [{ id: 10, name: "By User", config: { groupBy: "assignee" } }],
      2: [],
    });

    await makeProgram().parseAsync(["views"], { from: "user" });

    const logged = (console.log as jest.Mock).mock.calls.map((c) => c[0]).filter(Boolean);
    expect(logged.some((l) => l.includes("grouped by assignee"))).toBe(true);
  });

  it("prints 'No views found.' when all orgs have no views", async () => {
    mockOrgsAndViews({ 1: [], 2: [] });

    await makeProgram().parseAsync(["views"], { from: "user" });

    expect(console.log).toHaveBeenCalledWith("No views found.");
  });

  it("skips orgs whose views request fails and still shows others", async () => {
    mockGet.mockImplementation((path: string) => {
      if (path === "/orgs") return Promise.resolve({ data: { orgs } });
      if (path === "/orgs/1/views") return Promise.reject(new Error("403"));
      if (path === "/orgs/2/views")
        return Promise.resolve({ data: { views: [{ id: 20, name: "Works", config: {} }] } });
      return Promise.reject(new Error("unexpected"));
    });

    await makeProgram().parseAsync(["views"], { from: "user" });

    const logged = (console.log as jest.Mock).mock.calls.map((c) => c[0]).filter(Boolean);
    expect(logged.some((l) => l.includes("Works"))).toBe(true);
  });

  it("calls handleError when the orgs request fails", async () => {
    mockGet.mockRejectedValue(new Error("network"));
    (api.handleError as unknown as jest.Mock).mockImplementation(() => { throw new Error("handled"); });

    await expect(
      makeProgram().parseAsync(["views"], { from: "user" })
    ).rejects.toThrow("handled");

    expect(api.handleError).toHaveBeenCalled();
  });
});

// ─── hio view <name> ─────────────────────────────────────────────────────────

const flatTasksResponse = {
  groupBy: null,
  tasks: [
    {
      id: 1,
      title: "Fix login bug",
      assignee: { name: "Alice" },
      column: { name: "In Progress" },
      board: { name: "Backend" },
    },
    {
      id: 2,
      title: "Write docs",
      assignee: null,
      column: { name: "Done" },
      board: { name: "Backend" },
    },
  ],
};

const groupedTasksResponse = {
  groupBy: "assignee",
  groups: [
    {
      label: "Alice",
      tasks: [
        {
          id: 3,
          title: "Design header",
          assignee: { name: "Alice" },
          column: { name: "Todo" },
          board: { name: "Frontend" },
        },
      ],
    },
    {
      label: "Unassigned",
      tasks: [],
    },
  ],
};

function mockViewExecution(viewId: number, tasksResponse: any) {
  mockGet.mockImplementation((path: string) => {
    if (path === "/orgs") return Promise.resolve({ data: { orgs } });
    if (path === "/orgs/1/views")
      return Promise.resolve({ data: { views: [{ id: viewId, name: "My View", config: {} }] } });
    if (path === "/orgs/2/views") return Promise.resolve({ data: { views: [] } });
    if (path === `/orgs/1/views/${viewId}/tasks`)
      return Promise.resolve({ data: tasksResponse });
    return Promise.reject(new Error(`unexpected GET ${path}`));
  });
}

describe("hio view <name>", () => {
  it("renders a flat task list", async () => {
    mockViewExecution(10, flatTasksResponse);

    await makeProgram().parseAsync(["view", "My View"], { from: "user" });

    const logged = (console.log as jest.Mock).mock.calls.map((c) => c[0]).filter(Boolean);
    expect(logged.some((l) => l.includes("Fix login bug"))).toBe(true);
    expect(logged.some((l) => l.includes("Write docs"))).toBe(true);
  });

  it("shows assignee in flat list when present", async () => {
    mockViewExecution(10, flatTasksResponse);

    await makeProgram().parseAsync(["view", "My View"], { from: "user" });

    const logged = (console.log as jest.Mock).mock.calls.map((c) => c[0]).filter(Boolean);
    expect(logged.some((l) => l.includes("@Alice"))).toBe(true);
  });

  it("renders grouped output with group headers", async () => {
    mockViewExecution(10, groupedTasksResponse);

    await makeProgram().parseAsync(["view", "My View"], { from: "user" });

    const logged = (console.log as jest.Mock).mock.calls.map((c) => c[0]).filter(Boolean);
    expect(logged.some((l) => l.includes("Alice"))).toBe(true);
    expect(logged.some((l) => l.includes("Design header"))).toBe(true);
  });

  it("shows '(no tasks)' for empty groups", async () => {
    mockViewExecution(10, groupedTasksResponse);

    await makeProgram().parseAsync(["view", "My View"], { from: "user" });

    const logged = (console.log as jest.Mock).mock.calls.map((c) => c[0]).filter(Boolean);
    expect(logged.some((l) => l.includes("(no tasks)"))).toBe(true);
  });

  it("matches view name case-insensitively", async () => {
    mockViewExecution(10, flatTasksResponse);

    await makeProgram().parseAsync(["view", "my view"], { from: "user" });

    const logged = (console.log as jest.Mock).mock.calls.map((c) => c[0]).filter(Boolean);
    expect(logged.some((l) => l.includes("Fix login bug"))).toBe(true);
  });

  it("matches view name by substring when exact match fails", async () => {
    mockViewExecution(10, flatTasksResponse);

    await makeProgram().parseAsync(["view", "view"], { from: "user" });

    const logged = (console.log as jest.Mock).mock.calls.map((c) => c[0]).filter(Boolean);
    expect(logged.some((l) => l.includes("Fix login bug"))).toBe(true);
  });

  it("exits when no matching view is found", async () => {
    mockOrgsAndViews({ 1: [{ id: 10, name: "My View", config: {} }], 2: [] });

    await makeProgram().parseAsync(["view", "nonexistent"], { from: "user" });

    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining("nonexistent")
    );
    expect(process.exit).toHaveBeenCalledWith(1);
  });

  it("shows 'No tasks' message for empty flat list", async () => {
    mockViewExecution(10, { groupBy: null, tasks: [] });

    await makeProgram().parseAsync(["view", "My View"], { from: "user" });

    const logged = (console.log as jest.Mock).mock.calls.map((c) => c[0]).filter(Boolean);
    expect(logged.some((l) => l.includes("No tasks"))).toBe(true);
  });

  it("calls handleError when tasks request fails", async () => {
    mockGet.mockImplementation((path: string) => {
      if (path === "/orgs") return Promise.resolve({ data: { orgs } });
      if (path === "/orgs/1/views")
        return Promise.resolve({ data: { views: [{ id: 10, name: "My View", config: {} }] } });
      if (path === "/orgs/2/views") return Promise.resolve({ data: { views: [] } });
      return Promise.reject(new Error("500"));
    });
    (api.handleError as unknown as jest.Mock).mockImplementation(() => { throw new Error("handled"); });

    await expect(
      makeProgram().parseAsync(["view", "My View"], { from: "user" })
    ).rejects.toThrow("handled");

    expect(api.handleError).toHaveBeenCalled();
  });
});
