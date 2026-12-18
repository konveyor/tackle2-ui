import * as React from "react";
import { useTranslation } from "react-i18next";
import {
  Content,
  ContentVariants,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
  Panel,
  PanelMain,
  PanelMainBody,
  Stack,
  StackItem,
} from "@patternfly/react-core";

import { TargetProfile } from "@app/api/models";
import { EmptyTextMessage } from "@app/components/EmptyTextMessage";
import { RepositoryDetails } from "@app/components/detail-drawer";
import { SchemaDefinedField } from "@app/components/schema-defined-fields";

import { DecoratedApplication } from "../useDecoratedApplications";

import { buildParameterSections } from "./parameter-sections";
import { AdvancedOptionsState } from "./step-advanced-options";
import {
  ParameterState,
  buildSharedParameterLabelIcons,
  useGeneratorsForTargetProfile,
} from "./step-capture-parameters";

export const Review: React.FC<{
  applications: DecoratedApplication[];
  targetProfile: TargetProfile;
  parameters: ParameterState;
  advancedOptions: AdvancedOptionsState;
}> = ({ applications, targetProfile, parameters, advancedOptions }) => {
  const { t } = useTranslation();
  const { generators } = useGeneratorsForTargetProfile(targetProfile);
  const { sharedKeys } = React.useMemo(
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
  const showParameters = parameters.parametersRequired && parameters.parameters;

  return (
    <>
      <Content>
        <Content component={ContentVariants.h3}>
          {t("generateAssetsWizard.review.title")}
        </Content>
        <Content component={ContentVariants.p}>
          {t("generateAssetsWizard.review.description", {
            count: applications.length,
            targetProfile: targetProfile.name,
          })}
        </Content>
      </Content>

      <Panel>
        <PanelMain>
          <PanelMainBody>
            {applications.map((application) => (
              <DescriptionList isHorizontal key={application.id}>
                <DescriptionListGroup>
                  <DescriptionListTerm>
                    {t("terms.targetProfile")}
                  </DescriptionListTerm>
                  <DescriptionListDescription>
                    {targetProfile.name}
                  </DescriptionListDescription>
                </DescriptionListGroup>

                <DescriptionListGroup>
                  <DescriptionListTerm>Application</DescriptionListTerm>
                  <DescriptionListDescription>
                    <Stack>
                      <StackItem>{application.name}</StackItem>
                      <StackItem>
                        <Content component={ContentVariants.small}>
                          {application.description}
                        </Content>
                      </StackItem>
                    </Stack>
                  </DescriptionListDescription>
                </DescriptionListGroup>

                <DescriptionListGroup>
                  <DescriptionListTerm>
                    {t("terms.assetRepository")}
                  </DescriptionListTerm>
                  <DescriptionListDescription>
                    {!application.assets ? (
                      <EmptyTextMessage />
                    ) : (
                      <RepositoryDetails repository={application.assets} />
                    )}
                  </DescriptionListDescription>
                </DescriptionListGroup>

                {showParameters && (
                  <DescriptionListGroup style={{ alignItems: "flex-start" }}>
                    <DescriptionListTerm>
                      Generator Parameters
                    </DescriptionListTerm>
                    <DescriptionListDescription>
                      <div
                        style={{
                          border: "var(--pf-t--global--border--color--default)",
                          borderRadius: "3px",
                          padding: "16px",
                        }}
                      >
                        <SchemaDefinedField
                          id="generate-assets-parameters-review"
                          jsonDocument={parameters.parameters ?? {}}
                          jsonSchema={parameters.schema}
                          propertyLabelIcons={propertyLabelIcons}
                          booleanField="select"
                          isReadOnly={true}
                        />
                      </div>
                    </DescriptionListDescription>
                  </DescriptionListGroup>
                )}

                <DescriptionListGroup>
                  <DescriptionListTerm>
                    {t(
                      "generateAssetsWizard.advancedOptions.renderTemplatesLabel"
                    )}
                  </DescriptionListTerm>
                  <DescriptionListDescription>
                    {t(
                      advancedOptions.renderTemplates
                        ? "generateAssetsWizard.advancedOptions.renderTemplates-true"
                        : "generateAssetsWizard.advancedOptions.renderTemplates-false"
                    )}
                  </DescriptionListDescription>
                </DescriptionListGroup>
              </DescriptionList>
            ))}
          </PanelMainBody>
        </PanelMain>
      </Panel>
    </>
  );
};
