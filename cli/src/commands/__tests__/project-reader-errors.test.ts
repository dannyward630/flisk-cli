// Copyright (c) 2026 Flisk Landscape contributors
// SPDX-License-Identifier: MIT
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createTempProject, parseEnvelope, runFlisk } from "../../test-support/index.js";

const commands = ["status", "stacks", "resources"];
const service = {
  schemaVersion: 1,
  appType: "backend",
  stack: "main",
  command: "node server.js",
  port: 4000,
};

describe("read-only reports with a malformed project manifest", () => {
  it.each(commands)("fails %s consistently for JSON and terminal callers", (command) => {
    const projectJson = '{"project":';
    const root = createTempProject({
      projectJson,
      resources: { "main/api": service },
    });
    const manifest = join(root, ".flisk", "project.json");

    const json = runFlisk([command, "--json"], { cwd: root });
    expect(json.status).toBe(1);
    expect(parseEnvelope(json.stdout)).toMatchObject({
      data: null,
      errors: [{ code: "CONFIG_INVALID", message: expect.stringContaining(manifest) }],
    });

    const human = runFlisk([command], { cwd: root });
    expect(human.status).toBe(1);
    expect(human.stderr).toContain("Could not parse project.json");
    expect(human.stderr).toContain(manifest);
    expect(readFileSync(manifest, "utf8")).toBe(projectJson);
  });

  it.each(commands)("keeps %s working when optional project fields are absent", (command) => {
    const root = createTempProject({
      projectJson: { project: { name: "report-fixture" } },
      resources: { "main/api": service },
    });
    const result = runFlisk([command, "--json"], { cwd: root });
    expect(result.status).toBe(0);
    expect(parseEnvelope(result.stdout).errors).toEqual([]);
  });
});
