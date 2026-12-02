import { describe, expect, it } from "vitest";
import { shortAddress } from "./format";

describe("shortAddress", () => {
  it("recorta una dirección larga dejando el inicio y el final", () => {
    expect(shortAddress("GAXK7VVS44LTRNXZ7GMCTNSHD3LDAR5462ESF3M7PAFJFNMPIIMOB7HF")).toBe(
      "GAXK…B7HF",
    );
  });
});
