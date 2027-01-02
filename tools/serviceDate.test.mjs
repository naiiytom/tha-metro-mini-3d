import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { Engine, initSync } from "../src/sim/pkg/metro_sim_wasm.js";
import { resolveServiceDate } from "../src/sim/serviceDate.ts";

describe("resolveServiceDate", () => {
  /** A cache that ends on Thursday 31 December 2026, itself a public holiday. */
  const trains = (date) => (date > 20261231 ? 0 : date === 20261231 ? 156 : 173);

  it("leaves a covered date alone", () => {
    expect(resolveServiceDate(20261231, trains)).toBe(20261231);
  });

  it("uses the same weekday from the last covered week", () => {
    expect(resolveServiceDate(20270102, trains)).toBe(20261226); // Saturday
    expect(resolveServiceDate(20270104, trains)).toBe(20261228); // Monday
  });

  it("does not repeat a holiday timetable on ordinary weekdays", () => {
    expect(resolveServiceDate(20270107, trains)).toBe(20261224); // Thursday
  });

  it("gives up rather than looping when no date has trains", () => {
    expect(resolveServiceDate(20270102, () => 0)).toBe(20270102);
  });
});

describe("the committed timetable", () => {
  let engine;
  const out = new Float32Array(1024 * 8);
  const at = (date, hour) => engine.evaluate(date, hour * 3600, out);

  beforeAll(() => {
    initSync({ module: readFileSync("src/sim/pkg/metro_sim_wasm_bg.wasm") });
    engine = new Engine(new Uint8Array(readFileSync("public/data/network.tmb")));
  });

  it("has trains on every day of January 2027, just past the 20261113 feed's last day", () => {
    for (let day = 1; day <= 31; day++) {
      const date = 20270100 + day;
      const standIn = resolveServiceDate(date, (d) => at(d, 12));
      expect(at(standIn, 12), `${date} on ${standIn}`).toBeGreaterThan(0);
      expect(at(standIn, 23), `${date} on ${standIn}`).toBeGreaterThan(0);
    }
  });

  it("still finds a timetable years after the data went stale", () => {
    expect(at(resolveServiceDate(20300615, (d) => at(d, 12)), 12)).toBeGreaterThan(0);
  });
});
