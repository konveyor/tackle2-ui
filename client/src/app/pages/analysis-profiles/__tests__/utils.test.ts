import { Archetype } from "@app/api/models";

import { getAnalysisProfileUsage } from "../utils";

const archetype = (id: number, profiles: Archetype["profiles"]): Archetype =>
  ({
    id,
    name: `archetype-${id}`,
    description: "",
    comments: "",
    tags: [],
    criteria: [],
    profiles,
  }) as Archetype;

describe("getAnalysisProfileUsage", () => {
  const archetypes = [
    archetype(1, [
      {
        id: 10,
        name: "tp-a",
        generators: [],
        analysisProfile: { id: 5, name: "p5" },
      },
      {
        id: 11,
        name: "tp-b",
        generators: [],
        analysisProfile: { id: 6, name: "p6" },
      },
      {
        id: 12,
        name: "tp-c",
        generators: [],
        analysisProfile: { id: 5, name: "p5" },
      },
    ]),
    archetype(2, [{ id: 20, name: "tp-d", generators: [] }]),
    archetype(3, undefined),
    archetype(4, [
      {
        id: 40,
        name: "tp-e",
        generators: [],
        analysisProfile: { id: 6, name: "p6" },
      },
    ]),
  ];

  it("returns each referencing archetype with only the matching target profiles", () => {
    const usage = getAnalysisProfileUsage(archetypes, 5);
    expect(usage).toHaveLength(1);
    expect(usage[0].archetype.id).toBe(1);
    expect(usage[0].targetProfiles.map((tp) => tp.name)).toEqual([
      "tp-a",
      "tp-c",
    ]);
  });

  it("ignores archetypes without target profiles or without an analysis profile", () => {
    const usage = getAnalysisProfileUsage(archetypes, 6);
    expect(usage.map((u) => u.archetype.id)).toEqual([1, 4]);
  });

  it("returns nothing when the analysis profile is unused or unknown", () => {
    expect(getAnalysisProfileUsage(archetypes, 99)).toEqual([]);
    expect(getAnalysisProfileUsage(archetypes, undefined)).toEqual([]);
    expect(getAnalysisProfileUsage([], 5)).toEqual([]);
  });
});
