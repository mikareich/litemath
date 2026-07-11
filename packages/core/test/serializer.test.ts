import { describe, expect, it } from "vitest";
import { row, serializeLatex } from "../src";

describe("serializeLatex", () => {
  it("serializes all modeled parenthesis pairs", () => {
    const body = row([{ type: "char", value: "x" }]);
    expect(serializeLatex(row([{ type: "paren", pair: "[]", body }]))).toBe("[x]");
    expect(serializeLatex(row([{ type: "paren", pair: "{}", body }]))).toBe("\\{x\\}");
    expect(serializeLatex(row([{ type: "paren", pair: "||", body }]))).toBe("|x|");
  });

  it("does not add semantic overhead", () => {
    expect(serializeLatex(row([{ type: "symbol", name: "infty" }]))).toBe("\\infty");
  });

  it("serializes empty fields", () => {
    expect(serializeLatex(row([{ type: "fraction", num: row(), den: row() }]))).toBe("\\frac{}{}");
  });
});
