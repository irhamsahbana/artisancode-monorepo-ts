import { expect, test } from "bun:test";

import { shouldNotifyUpdate } from "./app-update";

const NONE = new Set<string>();

test("notifies when the fetched id differs from the running build", () => {
  expect(shouldNotifyUpdate("build-1", "build-2", NONE)).toBe(true);
});

test("does not notify for the same build id", () => {
  expect(shouldNotifyUpdate("build-1", "build-1", NONE)).toBe(false);
});

test("does not notify for an empty id", () => {
  expect(shouldNotifyUpdate("build-1", "", NONE)).toBe(false);
});

test("does not notify for a non-string id", () => {
  expect(shouldNotifyUpdate("build-1", undefined, NONE)).toBe(false);
  expect(shouldNotifyUpdate("build-1", 2, NONE)).toBe(false);
  expect(shouldNotifyUpdate("build-1", null, NONE)).toBe(false);
});

test("does not notify again for an id already notified", () => {
  expect(shouldNotifyUpdate("build-1", "build-2", new Set(["build-2"]))).toBe(
    false,
  );
});
