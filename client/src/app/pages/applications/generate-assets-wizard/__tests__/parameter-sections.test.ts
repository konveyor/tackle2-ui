import { Generator, JsonSchemaObject } from "@app/api/models";

import { buildParameterSections } from "../parameter-sections";

const generator = (
  id: number,
  name: string,
  properties: Record<string, JsonSchemaObject>
): Generator => ({
  id,
  kind: "test",
  name,
  params: { type: "object", properties },
});

describe("buildParameterSections", () => {
  it("groups each property under the last generator that declares it", () => {
    const gitops = generator(1, "Quickstart-OpenShift-GitOps", {
      "git-param1": { type: "string" },
      ns: { type: "string" },
    });
    const pipelines = generator(2, "Quickstart-OpenShift-Pipelines", {
      ns: { type: "string" },
      "pipe-param1": { type: "string" },
    });

    const { sections, sharedKeys } = buildParameterSections([
      gitops,
      pipelines,
    ]);

    expect(sections).toEqual([
      {
        id: "1",
        title: "Quickstart-OpenShift-GitOps",
        propertyKeys: ["git-param1"],
      },
      {
        id: "2",
        title: "Quickstart-OpenShift-Pipelines",
        propertyKeys: ["ns", "pipe-param1"],
      },
    ]);
    expect(sharedKeys.has("ns")).toBe(true);
    expect(sharedKeys.has("git-param1")).toBe(false);
  });

  it("keeps non-shared parameters in their own generator's section", () => {
    const a = generator(1, "A", { aOnly: { type: "string" } });
    const b = generator(2, "B", { bOnly: { type: "string" } });

    const { sections, sharedKeys } = buildParameterSections([a, b]);

    expect(sections.map((section) => section.propertyKeys)).toEqual([
      ["aOnly"],
      ["bOnly"],
    ]);
    expect(sharedKeys.size).toBe(0);
  });

  it("omits a generator whose only parameters are owned by a later generator", () => {
    const a = generator(1, "A", { shared: { type: "string" } });
    const b = generator(2, "B", {
      shared: { type: "string" },
      bOnly: { type: "string" },
    });

    const { sections } = buildParameterSections([a, b]);

    expect(sections).toEqual([
      { id: "2", title: "B", propertyKeys: ["shared", "bOnly"] },
    ]);
  });
});
