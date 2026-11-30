import test from "node:test";
import assert from "node:assert/strict";
import { formatDate, formatDateTime, timeAgo } from "./formatDate.js";
import { severityLabel, severityStyles } from "./severityColors.js";

test("formatDate and formatDateTime return placeholder for empty values", () => {
  assert.equal(formatDate(null), "—");
  assert.equal(formatDateTime(undefined), "—");
  assert.equal(timeAgo(""), "—");
});

test("timeAgo formats relative intervals accurately", () => {
  const now = Date.now();
  assert.equal(timeAgo(new Date(now - 10 * 1000).toISOString()), "just now");
  assert.equal(timeAgo(new Date(now - 5 * 60 * 1000).toISOString()), "5m ago");
  assert.equal(timeAgo(new Date(now - 3 * 3600 * 1000).toISOString()), "3h ago");
  assert.equal(timeAgo(new Date(now - 2 * 86400 * 1000).toISOString()), "2d ago");
});

test("severityLabel and severityStyles cover normal, warning, and critical", () => {
  assert.equal(severityLabel("critical"), "Critical");
  assert.equal(severityLabel("warning"), "Warning");
  assert.equal(severityLabel(""), "Normal");
  assert.ok(severityStyles.critical.bg.includes("dark:"));
});
