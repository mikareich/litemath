import { describe, expect, it } from "vitest";
import { LatexParseError, parseLatex } from "../src";

describe("parseLatex", () => {
  it.each(["0", "7", "a", "Z", "+", "-", "=", "<", ">", ",", "."])("parses character %s", (value) => {
    expect(parseLatex(value).children).toEqual([{ type: "char", value }]);
  });

  it.each(["pi", "cdot", "le", "ge", "ne", "pm", "infty", "rightarrow"])("parses symbol %s", (name) => {
    expect(parseLatex(`\\${name}`).children).toEqual([{ type: "symbol", name }]);
  });

  it("parses a fraction", () => {
    expect(parseLatex("\\frac{1}{x}").children[0]).toMatchObject({ type: "fraction" });
  });

  it("parses a square root", () => {
    expect(parseLatex("\\sqrt{x}").children[0]).toMatchObject({ type: "sqrt" });
  });

  it("parses simple parentheses", () => {
    expect(parseLatex("(x+1)").children[0]).toMatchObject({ type: "paren", pair: "()" });
  });

  it("parses left/right parentheses", () => {
    expect(parseLatex("\\left(x\\right)")).toEqual(parseLatex("(x)"));
  });

  it("parses a superscript", () => {
    expect(parseLatex("x^{2}").children[1]).toEqual({ type: "supsub", sup: parseLatex("2") });
  });

  it("parses a subscript", () => {
    expect(parseLatex("x_{i}").children[1]).toEqual({ type: "supsub", sub: parseLatex("i") });
  });

  it("combines superscript and subscript", () => {
    expect(parseLatex("x^{2}_{i}").children).toHaveLength(2);
  });

  it.each([
    ["\\wat", 0],
    [" ", 0],
    ["#", 0],
    ["}", 0],
    [")", 0],
    ["\\frac{1}", 8],
    ["\\sqrt", 5],
    ["x^2", 2],
    ["\\left[x\\right]", 5],
    ["x^{1}^{2}", 5],
  ])("rejects %s at position %i", (source, position) => {
    try {
      parseLatex(source);
      expect.fail("Expected LatexParseError");
    } catch (error) {
      expect(error).toBeInstanceOf(LatexParseError);
      expect((error as LatexParseError).position).toBe(position);
    }
  });
});
