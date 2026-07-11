import { describe, expect, it } from "vitest";
import { moveLeft, moveRight, moveVertical, parseLatex } from "../src";

describe("cursor navigation", () => {
  it("walks into numerator, denominator, and out", () => {
    const root = parseLatex("\\frac{1}{2}");
    let cursor = { row: root, index: 0 };
    cursor = moveRight(root, cursor);
    expect(cursor.row).toBe((root.children[0] as { num: unknown }).num);
    cursor = moveRight(root, cursor);
    cursor = moveRight(root, cursor);
    expect(cursor.row).toBe((root.children[0] as { den: unknown }).den);
    cursor = moveRight(root, cursor);
    cursor = moveRight(root, cursor);
    expect(cursor).toEqual({ row: root, index: 1 });
  });

  it("walks backward through denominator and numerator", () => {
    const root = parseLatex("\\frac{1}{2}");
    let cursor = moveLeft(root, { row: root, index: 1 });
    expect(cursor.index).toBe(1);
    cursor = moveLeft(root, cursor);
    cursor = moveLeft(root, cursor);
    expect(cursor.row).toBe((root.children[0] as { num: unknown }).num);
  });

  it("does nothing vertically at root", () => {
    const root = parseLatex("x");
    const cursor = { row: root, index: 1 };
    expect(moveVertical(root, cursor, "up")).toBe(cursor);
  });

  it.each([
    ["\\sqrt{x}", "radicand"],
    ["(x)", "body"],
  ])("enters and exits the %s field", (source, field) => {
    const root = parseLatex(source);
    const node = root.children[0] as unknown as Record<string, typeof root>;
    let cursor = moveRight(root, { row: root, index: 0 });
    expect(cursor.row).toBe(node[field]);
    cursor = moveRight(root, cursor);
    cursor = moveRight(root, cursor);
    expect(cursor).toEqual({ row: root, index: 1 });
    expect(moveLeft(root, cursor).row).toBe(node[field]);
  });

  it("walks through superscript then subscript", () => {
    const root = parseLatex("x^{2}_{i}");
    const script = root.children[1] as { sup: typeof root; sub: typeof root };
    let cursor = moveRight(root, { row: root, index: 1 });
    expect(cursor.row).toBe(script.sup);
    cursor = moveRight(root, moveRight(root, cursor));
    expect(cursor.row).toBe(script.sub);
    cursor = moveRight(root, moveRight(root, cursor));
    expect(cursor).toEqual({ row: root, index: 2 });
  });

  it("moves down and up while clamping field indexes", () => {
    const root = parseLatex("\\frac{123}{4}");
    const fraction = root.children[0] as { num: typeof root; den: typeof root };
    const down = moveVertical(root, { row: fraction.num, index: 3 }, "down");
    expect(down).toEqual({ row: fraction.den, index: 1 });
    expect(moveVertical(root, down, "up")).toEqual({ row: fraction.num, index: 1 });
  });

  it("traverses empty fraction fields", () => {
    const root = parseLatex("\\frac{}{}");
    const fraction = root.children[0] as { num: typeof root; den: typeof root };
    let cursor = moveRight(root, { row: root, index: 0 });
    expect(cursor).toEqual({ row: fraction.num, index: 0 });
    cursor = moveRight(root, cursor);
    expect(cursor).toEqual({ row: fraction.den, index: 0 });
    expect(moveRight(root, cursor)).toEqual({ row: root, index: 1 });
  });

  it("traverses nested structures without skipping parent fields", () => {
    const root = parseLatex("(\\sqrt{x})");
    const paren = root.children[0] as { body: typeof root };
    const sqrt = paren.body.children[0] as { radicand: typeof root };
    let cursor = moveRight(root, { row: root, index: 0 });
    cursor = moveRight(root, cursor);
    expect(cursor.row).toBe(sqrt.radicand);
    cursor = moveRight(root, moveRight(root, cursor));
    expect(cursor).toEqual({ row: paren.body, index: 1 });
    expect(moveRight(root, cursor)).toEqual({ row: root, index: 1 });
  });
});
