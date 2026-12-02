import { describe, expect, it } from "vitest";
import { outcomeColor, shortAddress } from "./format";

describe("shortAddress", () => {
  it("recorta una dirección larga dejando el inicio y el final", () => {
    expect(shortAddress("GAXK7VVS44LTRNXZ7GMCTNSHD3LDAR5462ESF3M7PAFJFNMPIIMOB7HF")).toBe(
      "GAXK…B7HF",
    );
  });
});

describe("outcomeColor", () => {
  it("usa verde para Win, rojo para Lose y ámbar para Draw", () => {
    expect(outcomeColor({ tag: "Win", values: undefined })).toContain("emerald");
    expect(outcomeColor({ tag: "Lose", values: undefined })).toContain("rose");
    expect(outcomeColor({ tag: "Draw", values: undefined })).toContain("amber");
  });
});
