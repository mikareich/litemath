import { describe, expect, it } from "vitest";
import { getTokens, parseLatex } from "../src";

describe("getTokens", () => {
  it("classifies primitive tokens", () => {
    expect(getTokens(parseLatex("2x+."))).toEqual([
      { type: "num", value: "2" },
      { type: "var", value: "x" },
      { type: "op", value: "+" },
      { type: "op", value: "." },
    ]);
  });

  it("linearizes nested structures in reader order", () => {
    expect(getTokens(parseLatex("\\frac{x^{2}}{\\sqrt{y}}"))).toEqual([
      { type: "frac-open", value: "\\frac{" },
      { type: "var", value: "x" },
      { type: "sup-open", value: "^{" },
      { type: "num", value: "2" },
      { type: "sup-close", value: "}" },
      { type: "frac-mid", value: "}{" },
      { type: "sqrt-open", value: "\\sqrt{" },
      { type: "var", value: "y" },
      { type: "sqrt-close", value: "}" },
      { type: "frac-close", value: "}" },
    ]);
  });

  it("emits parenthesis and symbol tokens", () => {
    expect(getTokens(parseLatex("(\\pi)"))).toEqual([
      { type: "paren-open", value: "(" },
      { type: "symbol", value: "pi" },
      { type: "paren-close", value: ")" },
    ]);
  });
});
