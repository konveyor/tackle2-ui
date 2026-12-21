import * as React from "react";
import { useTranslation } from "react-i18next";
import {
  Bullseye,
  EmptyState,
  EmptyStateBody,
  Spinner,
} from "@patternfly/react-core";
import { CubesIcon } from "@patternfly/react-icons";
import spacing from "@patternfly/react-styles/css/utilities/Spacing/spacing";
import { Table, Tbody, Td, Th, Thead, Tr } from "@patternfly/react-table";

import { AnalysisProfile } from "@app/api/models";
import { StateError } from "@app/components/StateError";
import { DrawerTabContent } from "@app/components/detail-drawer";
import { useFetchArchetypes } from "@app/queries/archetypes";

import { getAnalysisProfileUsage } from "../utils";

export interface TabArchetypesProps {
  analysisProfile: AnalysisProfile;
}

export const TabArchetypes: React.FC<TabArchetypesProps> = ({
  analysisProfile,
}) => {
  const { t } = useTranslation();
  const { archetypes, isFetching, error } = useFetchArchetypes();

  const usage = React.useMemo(
    () => getAnalysisProfileUsage(archetypes, analysisProfile.id),
    [archetypes, analysisProfile.id]
  );

  if (isFetching) {
    return (
      <Bullseye>
        <Spinner size="xl" />
      </Bullseye>
    );
  }

  if (error) {
    return (
      <Bullseye>
        <StateError />
      </Bullseye>
    );
  }

  if (usage.length === 0) {
    return (
      <Bullseye>
        <EmptyState
          headingLevel="h4"
          icon={CubesIcon}
          titleText={t("message.analysisProfileNotUsedTitle")}
        >
          <EmptyStateBody>
            {t("message.analysisProfileNotUsedDescription")}
          </EmptyStateBody>
        </EmptyState>
      </Bullseye>
    );
  }

  return (
    <DrawerTabContent>
      <Table
        aria-label={t("message.analysisProfileArchetypesTableLabel")}
        className={spacing.mtMd}
        variant="compact"
      >
        <Thead>
          <Tr>
            <Th>{t("terms.archetype")}</Th>
            <Th>{t("terms.targetProfiles")}</Th>
          </Tr>
        </Thead>
        <Tbody>
          {usage.map(({ archetype, targetProfiles }) => (
            <Tr key={archetype.id}>
              <Td width={40}>{archetype.name}</Td>
              <Td width={60}>
                {targetProfiles.map((profile) => profile.name).join(", ")}
              </Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
    </DrawerTabContent>
  );
};
