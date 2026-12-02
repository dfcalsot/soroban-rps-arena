import { describe, expect, it } from "vitest";
import { moveLabel } from "./rps";

describe("moveLabel", () => {
  it("traduce cada jugada al español", () => {
    expect(moveLabel({ tag: "Rock", values: undefined })).toBe("Piedra");
    expect(moveLabel({ tag: "Paper", values: undefined })).toBe("Papel");
    expect(moveLabel({ tag: "Scissors", values: undefined })).toBe("Tijera");
  });
});
