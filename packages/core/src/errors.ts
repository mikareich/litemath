export class LatexParseError extends Error {
  readonly position: number;

  constructor(message: string, position: number) {
    super(`${message} at position ${position}`);
    this.name = "LatexParseError";
    this.position = position;
  }
}
