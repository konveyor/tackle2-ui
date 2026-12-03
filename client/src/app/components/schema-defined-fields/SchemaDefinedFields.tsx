import { ReactElement, useMemo, useState } from "react";
import { Language } from "@patternfly/react-code-editor";
import { Panel, PanelHeader, PanelMain, Switch } from "@patternfly/react-core";

import { JsonSchemaObject } from "@app/api/models";

import { SchemaAsCodeEditor } from "./SchemaAsCodeEditor";
import { SchemaAsFields, SchemaFieldSection } from "./SchemaAsFields";
import { isComplexSchema } from "./utils";

export interface ISchemaDefinedFieldProps {
  id?: string;
  className?: string;
  jsonDocument: object;
  jsonSchema?: JsonSchemaObject;
  onDocumentChanged?: (newJsonDocument: object) => void;
  isReadOnly?: boolean;
  /** Language for the editor if the document/schema cannot render as fields. Defaults to Language.json. */
  editorLanguage?: Language.json | Language.yaml;
  /** Render the fields inside collapsible sections, e.g. one section per generator. */
  sections?: SchemaFieldSection[];
  /** Optional label icon per top-level property, keyed by property name. */
  propertyLabelIcons?: Record<string, ReactElement>;
  /** Render boolean properties as a true/false select instead of a checkbox. */
  booleanField?: "checkbox" | "select";
}

export const SchemaDefinedField = ({
  id = "schema-defined-field",
  className,
  jsonDocument,
  jsonSchema,
  onDocumentChanged,
  isReadOnly = false,
  editorLanguage = Language.json,
  sections,
  propertyLabelIcons,
  booleanField,
}: ISchemaDefinedFieldProps) => {
  const [isJsonView, setIsJsonView] = useState<boolean>(
    !jsonSchema || isComplexSchema(jsonSchema)
  );

  const onChangeHandler = (newJsonDocument: object) => {
    onDocumentChanged?.(newJsonDocument);
  };

  const isComplex = useMemo(() => {
    const isComplex = jsonSchema && isComplexSchema(jsonSchema);
    return isComplex;
  }, [jsonSchema]);

  return (
    <Panel className={className} id={id}>
      {jsonSchema && !isComplex ? (
        <PanelHeader>
          <Switch
            id={`${id}-json-toggle`}
            label={editorLanguage === Language.json ? "JSON" : "YAML"}
            isChecked={isJsonView}
            onChange={() => setIsJsonView(!isJsonView)}
          />
        </PanelHeader>
      ) : null}

      <PanelMain maxHeight="100%">
        {!jsonSchema || isComplex || isJsonView ? (
          <SchemaAsCodeEditor
            id={`${id}-as-code-editor`}
            isReadOnly={isReadOnly}
            jsonDocument={jsonDocument}
            jsonSchema={jsonSchema}
            onDocumentChanged={onChangeHandler}
            editorLanguage={editorLanguage}
          />
        ) : (
          <SchemaAsFields
            id={`${id}-as-fields`}
            isReadOnly={isReadOnly}
            jsonDocument={jsonDocument}
            jsonSchema={jsonSchema}
            onDocumentChanged={onChangeHandler}
            sections={sections}
            propertyLabelIcons={propertyLabelIcons}
            booleanField={booleanField}
          />
        )}
      </PanelMain>
    </Panel>
  );
};
