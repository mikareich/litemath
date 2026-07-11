import { LatexParseError } from "./errors";
import type { MathNode, Row, SupSub, SymbolName } from "./model";
import { row } from "./model";

const symbols = new Set<SymbolName>([
  "pi",
  "cdot",
  "le",
  "ge",
  "ne",
  "pm",
  "infty",
  "rightarrow",
]);

class Parser {
  private position = 0;

  constructor(private readonly source: string) {}

  parse(): Row {
    const result = this.parseRow();
    if (this.position !== this.source.length) this.fail("Unexpected input");
    return result;
  }

  private parseRow(stop?: string): Row {
    const children: MathNode[] = [];
    while (this.position < this.source.length && (!stop || !this.source.startsWith(stop, this.position))) {
      const current = this.source[this.position];
      if (current === "}" || current === ")") this.fail(`Unexpected '${current}'`);
      const node = this.parseAtom();
      children.push(node);

      while (this.peek() === "^" || this.peek() === "_") {
        const operatorPosition = this.position;
        const kind = this.source[this.position++] as "^" | "_";
        const value = this.parseGroup();
        let script = children.at(-1);
        if (script?.type !== "supsub") {
          script = { type: "supsub" };
          children.push(script);
        }
        const field = kind === "^" ? "sup" : "sub";
        if (script[field]) this.fail(`Duplicate '${kind}'`, operatorPosition);
        script[field] = value;
      }
    }
    if (stop) {
      if (!this.source.startsWith(stop, this.position)) this.fail(`Expected '${stop}'`);
      this.position += stop.length;
    }
    return row(children);
  }

  private parseAtom(): MathNode {
    const current = this.peek();
    if (!current) this.fail("Expected expression");
    if (/^[0-9a-zA-Z+\-=<>,.]$/.test(current)) {
      this.position++;
      return { type: "char", value: current };
    }
    if (current === "(") {
      this.position++;
      return { type: "paren", pair: "()", body: this.parseRow(")") };
    }
    if (current !== "\\") this.fail(`Unsupported character '${current}'`);

    const start = this.position++;
    const command = this.readCommand();
    if (command === "frac") {
      return { type: "fraction", num: this.parseGroup(), den: this.parseGroup() };
    }
    if (command === "sqrt") return { type: "sqrt", radicand: this.parseGroup() };
    if (command === "left") {
      if (this.peek() !== "(") this.fail("Only round \\left delimiters are supported");
      this.position++;
      return { type: "paren", pair: "()", body: this.parseRow("\\right)") };
    }
    if (symbols.has(command as SymbolName)) {
      if (this.peek() === " ") this.position++;
      return { type: "symbol", name: command as SymbolName };
    }
    this.fail(`Unsupported command '\\${command}'`, start);
  }

  private parseGroup(): Row {
    if (this.peek() !== "{") this.fail("Expected '{'");
    this.position++;
    return this.parseRow("}");
  }

  private readCommand(): string {
    const start = this.position;
    while (/[a-zA-Z]/.test(this.peek() ?? "")) this.position++;
    if (start === this.position) this.fail("Expected command", start - 1);
    return this.source.slice(start, this.position);
  }

  private peek(): string | undefined {
    return this.source[this.position];
  }

  private fail(message: string, position = this.position): never {
    throw new LatexParseError(message, position);
  }
}

export const parseLatex = (source: string): Row => new Parser(source).parse();
