import type { Cursor, MathNode, Row } from "./model";
import { childRows, findRowOwner } from "./tree";

const firstRow = (node: MathNode): Row | undefined => childRows(node)[0]?.[1];
const lastRow = (node: MathNode): Row | undefined => childRows(node).at(-1)?.[1];

export const moveRight = (root: Row, cursor: Cursor): Cursor => {
  if (cursor.index < cursor.row.children.length) {
    const next = cursor.row.children[cursor.index]!;
    const nested = firstRow(next);
    return nested ? { row: nested, index: 0 } : { row: cursor.row, index: cursor.index + 1 };
  }

  const owner = findRowOwner(root, cursor.row);
  if (!owner) return cursor;
  const rows = childRows(owner.node);
  const fieldIndex = rows.findIndex(([, value]) => value === cursor.row);
  const nextField = rows[fieldIndex + 1]?.[1];
  return nextField ? { row: nextField, index: 0 } : { row: owner.parent, index: owner.index + 1 };
};

export const moveLeft = (root: Row, cursor: Cursor): Cursor => {
  if (cursor.index > 0) {
    const previous = cursor.row.children[cursor.index - 1]!;
    const nested = lastRow(previous);
    return nested ? { row: nested, index: nested.children.length } : { row: cursor.row, index: cursor.index - 1 };
  }

  const owner = findRowOwner(root, cursor.row);
  if (!owner) return cursor;
  const rows = childRows(owner.node);
  const fieldIndex = rows.findIndex(([, value]) => value === cursor.row);
  const previousField = rows[fieldIndex - 1]?.[1];
  return previousField
    ? { row: previousField, index: previousField.children.length }
    : { row: owner.parent, index: owner.index };
};

export const moveVertical = (root: Row, cursor: Cursor, direction: "up" | "down"): Cursor => {
  let current = cursor.row;
  while (true) {
    const owner = findRowOwner(root, current);
    if (!owner) return cursor;
    if (owner.node.type === "fraction") {
      if (direction === "up" && owner.field === "den") return { row: owner.node.num, index: Math.min(cursor.index, owner.node.num.children.length) };
      if (direction === "down" && owner.field === "num") return { row: owner.node.den, index: Math.min(cursor.index, owner.node.den.children.length) };
    }
    if (owner.node.type === "supsub" && owner.node.sup && owner.node.sub) {
      if (direction === "up" && owner.field === "sub") return { row: owner.node.sup, index: Math.min(cursor.index, owner.node.sup.children.length) };
      if (direction === "down" && owner.field === "sup") return { row: owner.node.sub, index: Math.min(cursor.index, owner.node.sub.children.length) };
    }
    current = owner.parent;
  }
};
