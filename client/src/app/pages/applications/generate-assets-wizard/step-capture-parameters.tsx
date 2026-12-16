import * as React from "react";
import { yupResolver } from "@hookform/resolvers/yup";
import { UseFormReturn, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import * as yup from "yup";
import {
  Alert,
  AlertVariant,
  Bullseye,
  Button,
  Content,
  Form,
  Panel,
  PanelMain,
  PanelMainBody,
  Spinner,
  Tooltip,
} from "@patternfly/react-core";
import { ExclamationTriangleIcon } from "@patternfly/react-icons";

import { JsonDocument, JsonSchemaObject, TargetProfile } from "@app/api/models";
import { HookFormPFGroupController } from "@app/components/HookFormPFFields";
import { SchemaDefinedField } from "@app/components/schema-defined-fields";
import { jsonSchemaToYupSchema } from "@app/components/schema-defined-fields/utils";
import { useFetchGenerators } from "@app/queries/generators";
import {
  combineSchemas,
  isSchemaEmpty,
  schemaDefaults,
} from "@app/utils/json-schema";
import { wrapAsEvent } from "@app/utils/utils";

import { buildParameterSections } from "./parameter-sections";

export interface ParameterState {
  isValid: boolean;
  parametersRequired: boolean;
  parameters?: JsonDocument;
  schema?: JsonSchemaObject;
}
interface ParametersFormValues {
  parametersRequired: boolean;
  schema?: JsonSchemaObject;
  parameters?: JsonDocument;
}

const useParametersStateChangeHandler = (
  form: UseFormReturn<ParametersFormValues>,
  onParametersChanged: (parameterState: ParameterState) => void,
  generatorsResolved: boolean
) => {
  const {
    control,
    formState: { isValid },
  } = form;

  const watchedValues = useWatch({
    control,
    name: ["schema", "parameters", "parametersRequired"],
  });

  const parameterState = React.useMemo((): ParameterState => {
    const [schema, parameters, parametersRequired] = watchedValues;
    return {
      parametersRequired,
      schema,
      parameters,
      // Until the profile's generators resolve there is no schema to validate
      // against, so the step must stay blocked.
      isValid: generatorsResolved && (parametersRequired ? isValid : true),
    };
  }, [watchedValues, isValid, generatorsResolved]);

  React.useEffect(() => {
    onParametersChanged(parameterState);
  }, [onParametersChanged, parameterState]);
};

export const useGeneratorsForTargetProfile = (
  targetProfile?: TargetProfile
) => {
  const {
    generators: fetchedGenerators,
    isSuccess,
    fetchError,
    refetch,
    // Polling off for the wizard: the generators rarely change mid-flow, and a
    // settled error must stay visible so the user can reach the Retry action.
  } = useFetchGenerators(false);

  const allGenerators = React.useMemo(
    () =>
      !targetProfile
        ? []
        : targetProfile.generators
            .map(({ id }) => fetchedGenerators.find((g) => g.id === id))
            .filter(Boolean),
    [targetProfile, fetchedGenerators]
  );

  const generators = React.useMemo(
    () =>
      allGenerators.filter(
        (g) => Object.keys(g?.params?.properties ?? {}).length > 0
      ),
    [allGenerators]
  );

  return { generators, isSuccess, fetchError, refetch };
};

/** Builds the warning-label icon for parameters declared by several generators. */
export const buildSharedParameterLabelIcons = (
  sharedKeys: Set<string>,
  message: string
): Record<string, React.ReactElement> => {
  const icons: Record<string, React.ReactElement> = {};
  sharedKeys.forEach((key) => {
    icons[key] = (
      <Tooltip content={message}>
        <ExclamationTriangleIcon
          tabIndex={0}
          aria-label={message}
          color="var(--pf-t--global--icon--color--status--warning--default)"
        />
      </Tooltip>
    );
  });
  return icons;
};

export const CaptureParameters: React.FC<{
  targetProfile?: TargetProfile;
  onParametersChanged: (parameters: ParameterState) => void;
  initialParameters?: ParameterState;
}> = ({ targetProfile, onParametersChanged, initialParameters }) => {
  const { t } = useTranslation();
  const { generators, isSuccess, fetchError, refetch } =
    useGeneratorsForTargetProfile(targetProfile);
  const schema = React.useMemo(() => {
    const schemas = generators
      .map((g) => g.params)
      .filter(
        (params): params is JsonSchemaObject =>
          Object.keys(params?.properties ?? {}).length > 0
      );
    return schemas.length === 0 ? undefined : combineSchemas(schemas);
  }, [generators]);

  // Show one collapsible section per generator. A parameter declared by more
  // than one generator is shown once, under the generator whose definition the
  // combined schema kept, with a warning tooltip on the label.
  const { sections, sharedKeys } = React.useMemo(
    () => buildParameterSections(generators),
    [generators]
  );

  const propertyLabelIcons = React.useMemo(
    () =>
      buildSharedParameterLabelIcons(
        sharedKeys,
        t("generateAssetsWizard.sharedParameterTooltip")
      ),
    [sharedKeys, t]
  );

  const validationSchema = yup.object().shape({
    schema: yup.object().nullable(),
    parameters: yup
      .object()
      .when("schema", (schema: JsonSchemaObject | undefined) => {
        return schema
          ? jsonSchemaToYupSchema(schema, t)
          : yup.object().nullable();
      }),
  });

  const form = useForm<ParametersFormValues>({
    defaultValues: {
      parametersRequired: initialParameters?.parametersRequired ?? true,
      schema: initialParameters?.schema,
      parameters: initialParameters?.parameters ?? {},
    },
    resolver: yupResolver(validationSchema),
    mode: "all",
  });
  const { setValue, getValues, control } = form;

  const defaults = React.useMemo(() => schemaDefaults(schema), [schema]);

  // Seed the form whenever the combined schema changes (including when this
  // step remounts): start with the schema defaults, then spread the form's
  // current values so they win. Only keys missing from the form get a default,
  // so navigating back to this step does not overwrite what was entered.
  React.useEffect(() => {
    if (!isSuccess) {
      // The generators are still loading or the lookup failed. There is no
      // schema to validate against, so clear it; the state handler keeps the
      // step blocked until the generators resolve.
      setValue("schema", undefined);
      setValue("parametersRequired", false);
      return;
    }
    if (schema) {
      setValue("schema", schema);
      setValue("parametersRequired", !isSchemaEmpty(schema));
      setValue("parameters", {
        ...defaults,
        ...(getValues("parameters") ?? {}),
      });
    } else {
      setValue("schema", undefined);
      setValue("parametersRequired", false);
    }
  }, [isSuccess, schema, defaults, setValue, getValues]);

  useParametersStateChangeHandler(form, onParametersChanged, isSuccess);

  return (
    <>
      <Content style={{ marginBottom: "var(--pf-t--global--spacer--lg)" }}>
        <Content component="h3">
          {t("generateAssetsWizard.captureParameters.title")}
        </Content>

        {targetProfile ? (
          isSuccess ? (
            <Content component="p">
              {t("generateAssetsWizard.captureParameters.description", {
                count: generators.length,
                name: targetProfile?.name ?? "",
              })}
            </Content>
          ) : null
        ) : (
          <Alert
            variant={AlertVariant.danger}
            title={t(
              "generateAssetsWizard.captureParameters.noTargetProfileSelected"
            )}
          />
        )}
      </Content>

      <Panel>
        <PanelMain>
          <PanelMainBody>
            {targetProfile && !isSuccess ? (
              fetchError ? (
                <Alert
                  variant={AlertVariant.danger}
                  title={t(
                    "generateAssetsWizard.captureParameters.generatorsFetchError"
                  )}
                  actionLinks={
                    <Button variant="link" onClick={() => refetch()}>
                      {t("generateAssetsWizard.captureParameters.retry")}
                    </Button>
                  }
                />
              ) : (
                <Bullseye>
                  <Spinner
                    aria-label={t(
                      "generateAssetsWizard.captureParameters.generatorsLoading"
                    )}
                  />
                </Bullseye>
              )
            ) : isSchemaEmpty(schema) ? (
              <Alert
                variant={AlertVariant.info}
                title={t(
                  "generateAssetsWizard.captureParameters.noParametersRequired"
                )}
              />
            ) : (
              <Form>
                <HookFormPFGroupController
                  control={control}
                  name="parameters"
                  label={t(
                    "generateAssetsWizard.captureParameters.parametersLabel"
                  )}
                  fieldId="parameters"
                  renderInput={({ field: { value, name, onChange } }) => (
                    <SchemaDefinedField
                      id={name}
                      sections={sections}
                      propertyLabelIcons={propertyLabelIcons}
                      booleanField="select"
                      jsonDocument={value ?? {}}
                      jsonSchema={schema}
                      onDocumentChanged={(newJsonDocument) => {
                        onChange(wrapAsEvent(newJsonDocument, name));
                      }}
                    />
                  )}
                />
              </Form>
            )}
          </PanelMainBody>
        </PanelMain>
      </Panel>
    </>
  );
};
