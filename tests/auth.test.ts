jest.mock("../src/api");
jest.mock("../src/config");

import { Command } from "commander";
import * as api from "../src/api";
import * as config from "../src/config";
import { registerAuthCommands } from "../src/commands/auth";

const mockPost = jest.fn();
const mockGet = jest.fn();
const mockClient = { post: mockPost, get: mockGet };

beforeEach(() => {
  (api.createClient as jest.Mock).mockReturnValue(mockClient);
  jest.spyOn(console, "log").mockImplementation(() => {});
  jest.spyOn(process, "exit").mockImplementation(() => { throw new Error("process.exit"); });
});

function makeProgram() {
  const program = new Command();
  program.exitOverride();
  registerAuthCommands(program);
  return program;
}

// ─── login ───────────────────────────────────────────────────────────────────

describe("hio login", () => {
  it("saves both tokens and prints success on valid credentials", async () => {
    mockPost.mockResolvedValue({ data: { accessToken: "tok-123", refreshToken: "ref-456" } });

    await makeProgram().parseAsync(["login", "-e", "a@b.com", "-p", "secret"], { from: "user" });

    expect(mockPost).toHaveBeenCalledWith("/auth/login", { email: "a@b.com", password: "secret" });
    expect(config.saveTokens).toHaveBeenCalledWith("tok-123", "ref-456");
    expect(console.log).toHaveBeenCalledWith("Logged in successfully.");
  });

  it("calls handleError on failed login", async () => {
    mockPost.mockRejectedValue(new Error("401"));
    (api.handleError as unknown as jest.Mock).mockImplementation(() => { throw new Error("handled"); });

    await expect(
      makeProgram().parseAsync(["login", "-e", "a@b.com", "-p", "wrong"], { from: "user" })
    ).rejects.toThrow("handled");

    expect(api.handleError).toHaveBeenCalled();
  });
});

// ─── logout ──────────────────────────────────────────────────────────────────

describe("hio logout", () => {
  it("calls logout endpoint, clears tokens, and prints logged out", async () => {
    (config.getRefreshToken as jest.Mock).mockReturnValue("ref-456");
    mockPost.mockResolvedValue({});

    await makeProgram().parseAsync(["logout"], { from: "user" });

    expect(mockPost).toHaveBeenCalledWith("/auth/logout", { refreshToken: "ref-456" });
    expect(config.clearTokens).toHaveBeenCalled();
    expect(console.log).toHaveBeenCalledWith("Logged out.");
  });

  it("still clears tokens locally if logout endpoint fails", async () => {
    (config.getRefreshToken as jest.Mock).mockReturnValue("ref-456");
    mockPost.mockRejectedValue(new Error("network error"));

    await makeProgram().parseAsync(["logout"], { from: "user" });

    expect(config.clearTokens).toHaveBeenCalled();
    expect(console.log).toHaveBeenCalledWith("Logged out.");
  });

  it("skips logout endpoint when no refresh token is stored", async () => {
    (config.getRefreshToken as jest.Mock).mockReturnValue(undefined);

    await makeProgram().parseAsync(["logout"], { from: "user" });

    expect(mockPost).not.toHaveBeenCalled();
    expect(config.clearTokens).toHaveBeenCalled();
  });
});

// ─── me ──────────────────────────────────────────────────────────────────────

describe("hio me", () => {
  it("prints user info", async () => {
    mockGet.mockResolvedValue({ data: { user: { id: 1, email: "a@b.com", name: "Alice" } } });

    await makeProgram().parseAsync(["me"], { from: "user" });

    expect(mockGet).toHaveBeenCalledWith("/auth/me");
    expect(console.log).toHaveBeenCalledWith("ID:    1");
    expect(console.log).toHaveBeenCalledWith("Email: a@b.com");
    expect(console.log).toHaveBeenCalledWith("Name:  Alice");
  });

  it("skips name line when name is not set", async () => {
    mockGet.mockResolvedValue({ data: { user: { id: 2, email: "b@c.com", name: null } } });

    await makeProgram().parseAsync(["me"], { from: "user" });

    const calls = (console.log as jest.Mock).mock.calls.map((c) => c[0]);
    expect(calls).not.toContain(expect.stringContaining("Name:"));
  });

  it("calls handleError on request failure", async () => {
    mockGet.mockRejectedValue(new Error("403"));
    (api.handleError as unknown as jest.Mock).mockImplementation(() => { throw new Error("handled"); });

    await expect(
      makeProgram().parseAsync(["me"], { from: "user" })
    ).rejects.toThrow("handled");

    expect(api.handleError).toHaveBeenCalled();
  });
});
