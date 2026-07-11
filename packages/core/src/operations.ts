import type { Cursor, MathNode, Row } from "./model";
import { row } from "./model";
import { childRows, findRowOwner } from "./tree";

export const insertNode = (cursor: Cursor, node: MathNode): Cursor => {
  cursor.row.children.splice(cursor.index, 0, node);
  return { row: cursor.row, index: cursor.index + 1 };
};

export const insertFraction = (cursor: Cursor): Cursor => {
  const children = cursor.row.children;
  let start = cursor.index;
  const previous = children[cursor.index - 1];
  if (previous?.type === "char" && /\d/.test(previous.value)) {
    start--;
    while (start > 0) {
      const candidate = children[start - 1];
      if (candidate?.type !== "char" || !/\d/.test(candidate.value)) break;
      start--;
    }
  } else if (previous?.type === "char" && /[a-zA-Z]/.test(previous.value)) {
    start--;
  } else if (previous?.type === "paren") {
    start--;
  }

  const moved = children.splice(start, cursor.index - start);
  const fraction = { type: "fraction", num: row(moved), den: row() } as const;
  children.splice(start, 0, fraction);
  return moved.length ? { row: fraction.den, index: 0 } : { row: fraction.num, index: 0 };
};

export const insertScript = (root: Row, cursor: Cursor, field: "sup" | "sub"): Cursor => {
  const owner = findRowOwner(root, cursor.row);
  if (owner?.node.type === "supsub" && owner.field !== field) {
    let target = owner.node[field];
    if (!target) {
      target = row();
      owner.node[field] = target;
    }
    return { row: target, index: target.children.length };
  }
  const children = cursor.row.children;
  let scriptIndex = cursor.index - 1;
  let script = children[scriptIndex];
  if (script?.type !== "supsub") {
    scriptIndex = cursor.index;
    script = children[scriptIndex];
  }
  if (script?.type !== "supsub") {
    if (cursor.index === 0) return cursor;
    script = { type: "supsub" };
    scriptIndex = cursor.index;
    children.splice(scriptIndex, 0, script);
  }
  let target = script[field];
  if (!target) {
    target = row();
    script[field] = target;
  }
  return { row: target, index: target.children.length };
};

export const insertParen = (cursor: Cursor): Cursor => {
  const body = row();
  cursor.row.children.splice(cursor.index, 0, { type: "paren", pair: "()", body });
  return { row: body, index: 0 };
};

export const exitParen = (root: Row, cursor: Cursor): Cursor => {
  let current = cursor.row;
  while (true) {
    const owner = findRowOwner(root, current);
    if (!owner) return cursor;
    if (owner.node.type === "paren") return { row: owner.parent, index: owner.index + 1 };
    current = owner.parent;
  }
};

export const backspace = (root: Row, cursor: Cursor): Cursor => {
  if (cursor.index > 0) {
    const previous = cursor.row.children[cursor.index - 1]!;
    const rows = childRows(previous);
    if (rows.length) {
      const flattened = rows.flatMap(([, value]) => value.children);
      cursor.row.children.splice(cursor.index - 1, 1, ...flattened);
      return { row: cursor.row, index: cursor.index - 1 + flattened.length };
    }
    cursor.row.children.splice(cursor.index - 1, 1);
    return { row: cursor.row, index: cursor.index - 1 };
  }
  const owner = findRowOwner(root, cursor.row);
  if (!owner) return cursor;
  const rows = childRows(owner.node);
  const fieldIndex = rows.findIndex(([, value]) => value === cursor.row);
  const before = rows.slice(0, fieldIndex).reduce((total, [, value]) => total + value.children.length, 0);
  const flattened = rows.flatMap(([, value]) => value.children);
  owner.parent.children.splice(owner.index, 1, ...flattened);
  return { row: owner.parent, index: owner.index + before };
};
