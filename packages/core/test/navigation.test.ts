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
});
