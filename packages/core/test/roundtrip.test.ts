import { describe, expect, it } from "vitest";
import { parseLatex, serializeLatex } from "../src";

describe("parser/serializer round trips", () => {
  it.each([
    "3x+1",
    "\\frac{1}{2}",
    "\\sqrt{x+1}",
    "x^{2}",
    "x_{i}",
    "x^{2}_{i}",
    "(a+b)",
    "\\pi\\cdot2",
    "\\frac{1}{\\frac{2}{\\frac{3}{4}}}",
    "(\\sqrt{x^{2}+1})",
  ])("round trips %s", (source) => {
    const tree = parseLatex(source);
    expect(parseLatex(serializeLatex(tree))).toEqual(tree);
  });

  it("canonicalizes left/right parentheses", () => {
    expect(serializeLatex(parseLatex("\\left(x\\right)"))).toBe("(x)");
  });

  it.each(["pi", "cdot", "le", "ge", "ne", "pm", "infty", "rightarrow"])("separates symbol %s from a following variable", (name) => {
    const tree = parseLatex(`\\${name} x`);
    expect(parseLatex(serializeLatex(tree))).toEqual(tree);
    expect(serializeLatex(tree)).toBe(`\\${name} x`);
  });
});
