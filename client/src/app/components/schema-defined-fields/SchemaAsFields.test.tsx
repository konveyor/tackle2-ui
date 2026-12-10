import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { JsonSchemaObject } from "@app/api/models";

import { SchemaAsFields } from "./SchemaAsFields";

const schema: JsonSchemaObject = {
  type: "object",
  properties: {
    replicas: {
      type: "number",
      default: 2,
      description: "Number of pods",
    },
    enabled: {
      type: "boolean",
      default: true,
      description: "Turn the feature on",
    },
  },
};

describe("SchemaAsFields", () => {
  it("renders one input per property, labelled with the property name", () => {
    render(<SchemaAsFields id="test" jsonDocument={{}} jsonSchema={schema} />);

    expect(screen.getByLabelText("replicas")).toBeInTheDocument();
    expect(screen.getByLabelText("enabled")).toBeInTheDocument();
  });

  it("shows the description of each property as helper text", () => {
    render(<SchemaAsFields id="test" jsonDocument={{}} jsonSchema={schema} />);

    expect(screen.getByText("Number of pods")).toBeInTheDocument();
    expect(screen.getByText("Turn the feature on")).toBeInTheDocument();
  });

  it("renders boolean properties as a select when requested", () => {
    render(
      <SchemaAsFields
        id="test"
        jsonDocument={{}}
        jsonSchema={schema}
        booleanField="select"
      />
    );

    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.getByRole("button", { name: "enabled" })).toBeInTheDocument();
  });

  it("renders the listed properties inside a collapsible section", () => {
    render(
      <SchemaAsFields
        id="test"
        jsonDocument={{}}
        jsonSchema={schema}
        sections={[
          {
            id: "generator-1",
            title: "My generator",
            propertyKeys: ["replicas"],
          },
        ]}
      />
    );

    expect(screen.getByText("My generator")).toBeInTheDocument();
    expect(screen.getByLabelText("replicas")).toBeInTheDocument();
    expect(screen.getByText("Number of pods")).toBeInTheDocument();
    // Properties not listed in a section still render.
    expect(screen.getByLabelText("enabled")).toBeInTheDocument();
  });

  it("renders an overlapping property in the last section that lists it", () => {
    const overlappingSchema: JsonSchemaObject = {
      type: "object",
      properties: {
        ns: { type: "string" },
        aParam: { type: "string" },
        bParam: { type: "string" },
      },
    };

    render(
      <SchemaAsFields
        id="test"
        jsonDocument={{}}
        jsonSchema={overlappingSchema}
        sections={[
          { id: "A", title: "Group A", propertyKeys: ["ns", "aParam"] },
          { id: "B", title: "Group B", propertyKeys: ["ns", "bParam"] },
        ]}
      />
    );

    // "ns" appears in both sections; it is rendered only in the last one (B),
    // so the DOM order is: aParam (A), ns (B), bParam (B).
    const inputIds = Array.from(document.querySelectorAll("input")).map(
      (input) => input.id
    );
    expect(inputIds).toEqual(["field-aParam", "field-ns", "field-bParam"]);
    expect(screen.getAllByLabelText("ns")).toHaveLength(1);
  });

  it("keeps a dotted property name as a single flat key when the value is edited", async () => {
    const dottedSchema: JsonSchemaObject = {
      type: "object",
      properties: {
        "workspace.storageSize": {
          type: "string",
          default: "1Gi",
          description: "Size of the workspace volume",
        },
      },
    };
    const onDocumentChanged = jest.fn();

    render(
      <SchemaAsFields
        id="test"
        jsonDocument={{ "workspace.storageSize": "1Gi" }}
        jsonSchema={dottedSchema}
        onDocumentChanged={onDocumentChanged}
      />
    );

    const input = screen.getByLabelText("workspace.storageSize");
    await userEvent.clear(input);
    await userEvent.type(input, "4Gi");

    await waitFor(() =>
      expect(onDocumentChanged).toHaveBeenLastCalledWith({
        "workspace.storageSize": "4Gi",
      })
    );
  });
});
