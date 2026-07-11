import { LiteMathInput, PRESET_ALGEBRA, VirtualKeyboard } from "/packages/core/dist/index.js";

const host = document.querySelector("#math-input");
const latex = document.querySelector("#latex");
const tokens = document.querySelector("#tokens");
const engine = new LiteMathInput(host, { value: "\\frac{x^{2}+1}{2}" });
new VirtualKeyboard(document.querySelector("#keyboard"), engine, PRESET_ALGEBRA);

const update = () => {
  latex.textContent = engine.getLatex();
  tokens.textContent = JSON.stringify(engine.getTokens(), null, 2);
};
engine.addEventListener("change", update);
update();
