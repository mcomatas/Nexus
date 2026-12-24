import { test, expect } from "bun:test";
import { parseUsername } from "../src/lib/validation.ts";

test("parseUsername trims and lowercases", () => {
  expect(parseUsername("  Mike_99 ")).toBe("mike_99");
});

test("parseUsername accepts 3 to 20 characters", () => {
  expect(parseUsername("ab")).toBeNull();
  expect(parseUsername("abc")).toBe("abc");
  expect(parseUsername("a".repeat(20))).toBe("a".repeat(20));
  expect(parseUsername("a".repeat(21))).toBeNull();
});

test("parseUsername rejects characters outside the allowed set", () => {
  for (const name of ["mike/c", "mike c", "mike?", "mike#1", "mike.c", "miké", "mike🎮"]) {
    expect(parseUsername(name)).toBeNull();
  }
});

test("parseUsername rejects non-strings", () => {
  for (const value of [undefined, null, 12345, {}, ["mike"]]) {
    expect(parseUsername(value)).toBeNull();
  }
});
