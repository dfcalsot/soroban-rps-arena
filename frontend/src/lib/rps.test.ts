import { describe, expect, it } from "vitest";
import { moveLabel, outcomeLabel } from "./rps";

describe("moveLabel", () => {
  it("traduce cada jugada al español", () => {
    expect(moveLabel({ tag: "Rock", values: undefined })).toBe("Piedra");
    expect(moveLabel({ tag: "Paper", values: undefined })).toBe("Papel");
    expect(moveLabel({ tag: "Scissors", values: undefined })).toBe("Tijera");
  });
});

describe("outcomeLabel", () => {
  it("traduce cada resultado al español", () => {
    expect(outcomeLabel({ tag: "Win", values: undefined })).toBe("Ganaste");
    expect(outcomeLabel({ tag: "Lose", values: undefined })).toBe("Perdiste");
    expect(outcomeLabel({ tag: "Draw", values: undefined })).toBe("Empate");
  });
});
