import type { EditorCommand } from "./editor";
import type { Key, KeyboardLayout } from "./keyboard";

const latex = (label: string, value: string, aria = label): Key => ({ label, latex: value, aria });
const command = (label: string, value: EditorCommand, aria: string, span?: number): Key => ({ label, command: value, aria, ...(span ? { span } : {}) });

const numbers = ["7", "8", "9", "4", "5", "6", "1", "2", "3", "0"].map((value) => latex(value, value));
const navigation: Key[] = [
  command("←", "left", "Move left"),
  command("↑", "up", "Move up"),
  command("↓", "down", "Move down"),
  command("→", "right", "Move right"),
  command("⌫", "backspace", "Backspace"),
  command("Enter", "submit", "Submit expression", 2),
];

export const PRESET_BASIC: KeyboardLayout = {
  tabs: [{
    id: "basic",
    label: "Basic",
    rows: [
      numbers.slice(0, 3),
      numbers.slice(3, 6),
      numbers.slice(6, 9),
      [numbers[9]!, latex("+", "+", "Plus"), latex("−", "-", "Minus"), latex("×", "\\cdot", "Multiply"), command("a/b", "fraction", "Fraction")],
      [latex("=", "=", "Equals"), latex(".", ".", "Decimal point"), ...navigation],
    ],
  }],
};

export const PRESET_ALGEBRA: KeyboardLayout = {
  tabs: [
    { id: "terms", label: "Terms", rows: [
      [latex("x", "x"), latex("y", "y"), latex("a", "a"), latex("b", "b"), latex("π", "\\pi", "Pi")],
      [latex("+", "+", "Plus"), latex("−", "-", "Minus"), latex("×", "\\cdot", "Multiply"), command("a/b", "fraction", "Fraction")],
      [command("x²", "sup", "Power"), command("xᵢ", "sub", "Subscript"), command("( )", "paren", "Parentheses"), command("√", "sqrt", "Square root")],
      navigation,
    ] },
    { id: "relations", label: "Relations", rows: [
      [latex("=", "=", "Equals"), latex("<", "<", "Less than"), latex(">", ">", "Greater than")],
      [latex("≤", "\\le", "Less than or equal"), latex("≥", "\\ge", "Greater than or equal"), latex("≠", "\\ne", "Not equal")],
      [latex("±", "\\pm", "Plus or minus"), latex("→", "\\rightarrow", "Right arrow")],
      navigation,
    ] },
  ],
};

export const PRESET_ANALYSIS: KeyboardLayout = {
  tabs: [
    { id: "functions", label: "Functions", rows: [
      [latex("e", "e"), latex("π", "\\pi", "Pi"), latex("ln", "ln", "Natural logarithm"), latex("∞", "\\infty", "Infinity")],
      [command("xⁿ", "sup", "Power"), command("√", "sqrt", "Square root"), command("a/b", "fraction", "Fraction")],
      [latex("+", "+", "Plus"), latex("−", "-", "Minus"), latex("×", "\\cdot", "Multiply"), latex("=", "=", "Equals")],
      navigation,
    ] },
    { id: "variables", label: "Variables", rows: [
      [latex("x", "x"), latex("y", "y"), latex("t", "t"), latex("n", "n")],
      [command("( )", "paren", "Parentheses"), command("xᵢ", "sub", "Subscript"), latex(",", ",", "Comma")],
      navigation,
    ] },
  ],
};
