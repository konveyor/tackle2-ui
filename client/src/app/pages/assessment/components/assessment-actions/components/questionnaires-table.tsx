import "./questionnaires-table.css";
import { useState } from "react";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { Table, Tbody, Td, Th, Thead, Tr } from "@patternfly/react-table";

import {
  Application,
  Archetype,
  AssessmentWithSectionOrder,
  Questionnaire,
} from "@app/api/models";
import { NoDataEmptyState } from "@app/components/NoDataEmptyState";
import {
  ConditionalTableBody,
  TableHeaderContentWithControls,
  TableRowContentWithControls,
} from "@app/components/TableControls";
import { useLocalTableControls } from "@app/hooks/table-controls";

import AssessmentModal from "../../assessment-wizard/assessment-wizard-modal";

import DynamicAssessmentActionsRow from "./dynamic-assessment-actions-row";

interface QuestionnairesTableProps {
  tableName: string;
  isLoading: boolean;
  isReadonly?: boolean;
  application?: Application;
  archetype?: Archetype;
  assessments?: AssessmentWithSectionOrder[];
  questionnaires?: Questionnaire[];
}

const QuestionnairesTable: React.FC<QuestionnairesTableProps> = ({
  assessments,
  questionnaires,
  isReadonly,
  application,
  archetype,
  tableName,
  isLoading,
}) => {
  const { t } = useTranslation();
  const tableControls = useLocalTableControls({
    tableName: "questionnaires-table",
    idProperty: "id",
    dataNameProperty: "name",
    items: questionnaires || [],
    columnNames: {
      questionnaires: tableName,
    },
    variant: "compact",
  });

  const {
    currentPageItems,
    numRenderedColumns,
    propHelpers: { tableProps, getThProps, getTdProps },
  } = tableControls;

  const [createdAssessment, setCreatedAssessment] =
    useState<AssessmentWithSectionOrder | null>(null);
  const [isNewAssessment, setIsNewAssessment] = useState(false);
  const handleModalOpen = (
    assessment: AssessmentWithSectionOrder,
    isNewAssessment: boolean
  ) => {
    setCreatedAssessment(assessment);
    setIsNewAssessment(isNewAssessment);
  };

  const handleModalClose = () => {
    setCreatedAssessment(null);
  };

  return (
    <>
      <Table
        {...tableProps}
        aria-label={`Questionnaire table for assessment actions`}
        style={{ background: "none" }}
      >
        <Thead>
          <Tr>
            <TableHeaderContentWithControls {...tableControls}>
              <Th {...getThProps({ columnKey: "questionnaires" })} />
              {application || archetype ? (
                <Th screenReaderText={t("actions.rowActions")} />
              ) : null}
            </TableHeaderContentWithControls>
          </Tr>
        </Thead>
        <ConditionalTableBody
          isNoData={questionnaires?.length === 0}
          numRenderedColumns={numRenderedColumns}
          isLoading={isLoading}
          noDataEmptyState={
            <div>
              <NoDataEmptyState title="No Questionnaires are currently available to be taken. " />
            </div>
          }
        >
          <Tbody>
            {currentPageItems?.map((questionnaire, rowIndex) => {
              const matchingArchetypeAssessment = assessments?.find(
                (assessment) =>
                  assessment.questionnaire.id === questionnaire.id &&
                  assessment?.archetype?.id === archetype?.id
              );

              const matchingApplicationAssessment = assessments?.find(
                (assessment) =>
                  assessment.questionnaire.id === questionnaire.id &&
                  assessment?.application?.id === application?.id
              );

              return (
                <Tr key={questionnaire.name} className="actions-row">
                  <TableRowContentWithControls
                    {...tableControls}
                    item={questionnaire}
                    rowIndex={rowIndex}
                  >
                    <Td
                      width={20}
                      {...getTdProps({ columnKey: "questionnaires" })}
                      className="actions-col"
                    >
                      {questionnaire.name}
                    </Td>
                    {application || archetype ? (
                      <DynamicAssessmentActionsRow
                        assessment={
                          archetype
                            ? matchingArchetypeAssessment
                            : matchingApplicationAssessment
                        }
                        questionnaire={questionnaire}
                        application={application}
                        archetype={archetype}
                        isReadonly={isReadonly}
                        onOpenModal={handleModalOpen}
                      />
                    ) : null}
                  </TableRowContentWithControls>
                </Tr>
              );
            })}
          </Tbody>
        </ConditionalTableBody>
      </Table>
      <AssessmentModal
        isOpen={!!createdAssessment}
        onRequestClose={handleModalClose}
        assessment={createdAssessment}
        isNewAssessment={isNewAssessment}
      />
    </>
  );
};

export default QuestionnairesTable;
