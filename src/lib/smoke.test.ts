import { expect, test } from "vitest";
import { suma } from "@/lib/smoke";

test("suma 2 + 3 da 5", () => {
  expect(suma(2, 3)).toBe(5);
});
