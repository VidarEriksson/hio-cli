jest.mock("../src/config");

import * as config from "../src/config";
import { expandAlias } from "../src/expandAlias";

describe("expandAlias", () => {
  it("expands a known alias", () => {
    (config.getAliases as jest.Mock).mockReturnValue({ lb: "ls boards" });

    const result = expandAlias(["node", "hio", "lb"]);

    expect(result).toEqual(["node", "hio", "ls", "boards"]);
  });

  it("passes through extra args after the alias", () => {
    (config.getAliases as jest.Mock).mockReturnValue({ lb: "ls boards" });

    const result = expandAlias(["node", "hio", "lb", "--extra"]);

    expect(result).toEqual(["node", "hio", "ls", "boards", "--extra"]);
  });

  it("returns argv unchanged when no alias matches", () => {
    (config.getAliases as jest.Mock).mockReturnValue({ lb: "ls boards" });

    const argv = ["node", "hio", "me"];
    const result = expandAlias(argv);

    expect(result).toBe(argv);
  });

  it("returns argv unchanged when no aliases are set", () => {
    (config.getAliases as jest.Mock).mockReturnValue({});

    const argv = ["node", "hio", "ls", "boards"];
    const result = expandAlias(argv);

    expect(result).toBe(argv);
  });
});
