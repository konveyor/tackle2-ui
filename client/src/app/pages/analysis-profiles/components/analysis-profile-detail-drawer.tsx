import * as React from "react";
import { useTranslation } from "react-i18next";
import {
  Content,
  Tab,
  TabTitleText,
  Tabs,
  Title,
} from "@patternfly/react-core";
import spacing from "@patternfly/react-styles/css/utilities/Spacing/spacing";

import { AnalysisProfile } from "@app/api/models";
import { PageDrawerContent } from "@app/components/PageDrawerContext";
import {
  DrawerTabsContainer,
  NoEntitySelected,
} from "@app/components/detail-drawer";

import { TabArchetypes } from "./tab-archetypes";
import { TabDetailsContent } from "./tab-details-content";
import { WizardBasedTabDetails } from "./wizard-based-tab-details";

interface IAnalysisProfileDetailDrawerProps {
  onCloseClick: () => void;
  analysisProfile: AnalysisProfile | null;
}

enum TabKey {
  Summary = 0,
  Details = 1,
  Archetypes = 2,
}

const AnalysisProfileDetailDrawer: React.FC<
  IAnalysisProfileDetailDrawerProps
> = ({ onCloseClick, analysisProfile }) => {
  const { t } = useTranslation();
  const [activeTabKey, setActiveTabKey] = React.useState<TabKey>(
    TabKey.Summary
  );

  return (
    <PageDrawerContent
      isExpanded={!!analysisProfile}
      onCloseClick={onCloseClick}
      pageKey="analysis-profile-details"
      header={
        <Content>
          <Content component="small" className={spacing.mb_0}>
            {t("titles.analysisProfileDrawer")}
          </Content>
          <Title headingLevel="h2" size="lg" className={spacing.mtXs}>
            {analysisProfile
              ? analysisProfile.name
              : t("message.noAnalysisProfileSelected")}
          </Title>
        </Content>
      }
    >
      {analysisProfile ? (
        <DrawerTabsContainer>
          <Tabs
            activeKey={activeTabKey}
            onSelect={(_event, tabKey) => setActiveTabKey(tabKey as TabKey)}
          >
            <Tab
              eventKey={TabKey.Summary}
              title={<TabTitleText>{t("terms.summary")}</TabTitleText>}
            >
              <WizardBasedTabDetails analysisProfile={analysisProfile} />
            </Tab>
            <Tab
              eventKey={TabKey.Details}
              title={<TabTitleText>{t("terms.details")}</TabTitleText>}
            >
              <TabDetailsContent analysisProfile={analysisProfile} />
            </Tab>
            <Tab
              eventKey={TabKey.Archetypes}
              title={<TabTitleText>{t("terms.archetypes")}</TabTitleText>}
            >
              <TabArchetypes analysisProfile={analysisProfile} />
            </Tab>
          </Tabs>
        </DrawerTabsContainer>
      ) : (
        <NoEntitySelected
          entityName={t("terms.analysisProfile").toLowerCase()}
        />
      )}
    </PageDrawerContent>
  );
};

export default AnalysisProfileDetailDrawer;
