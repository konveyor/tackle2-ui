import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw/http";
import { MemoryRouter } from "react-router";

import {
  Application,
  AssessmentWithSectionOrder,
  Questionnaire,
} from "@app/api/models";
import { render, screen, waitFor } from "@app/test-config/test-utils";
import { server } from "@mocks/server";

import QuestionnairesTable from "../questionnaires-table";

jest.mock(
  "../../../assessment-stakeholders-form/assessment-stakeholders-form",
  () => ({
    AssessmentStakeholdersForm: () => null,
    combineAndGroupStakeholderRefs: () => [],
  })
);

const riskMessages = { green: "", red: "", unknown: "", yellow: "" };

const application = { id: 1, name: "app" } as Application;

const questionnaire: Questionnaire = {
  id: 1,
  name: "questionnaire",
  description: "",
  revision: 1,
  questions: 1,
  rating: "",
  required: true,
  sections: [],
  thresholds: {},
  riskMessages,
};

const emptyAssessment: AssessmentWithSectionOrder = {
  id: 7,
  name: "assessment",
  description: "",
  application: { id: 1, name: "app" },
  questionnaire: { id: 1, name: "questionnaire" },
  status: "empty",
  risk: "unknown",
  thresholds: {},
  riskMessages,
  sections: [],
};

describe("QuestionnairesTable", () => {
  const deletedIds: string[] = [];

  beforeEach(() => {
    deletedIds.length = 0;
    server.use(
      http.post("/hub/applications/:id/assessments", () =>
        HttpResponse.json(emptyAssessment)
      ),
      http.delete("/hub/assessments/:id", ({ params }) => {
        deletedIds.push(String(params.id));
        return new HttpResponse(null, { status: 204 });
      })
    );
  });

  afterEach(() => {
    server.resetHandlers();
  });

  const openAndLeaveWizard = async (
    action: string,
    assessments: AssessmentWithSectionOrder[]
  ) => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <QuestionnairesTable
          tableName="Required questionnaires"
          isLoading={false}
          application={application}
          questionnaires={[questionnaire]}
          assessments={assessments}
        />
      </MemoryRouter>
    );

    await user.click(screen.getByRole("button", { name: action }));
    await user.click(
      await screen.findByRole("button", { name: "actions.cancel" })
    );
    await user.click(
      await screen.findByRole("button", { name: "actions.continue" })
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );
  };

  it("keeps a saved draft when it is reopened and left unchanged", async () => {
    await openAndLeaveWizard("Continue", [emptyAssessment]);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(deletedIds).toEqual([]);
  });

  it("discards a new assessment when it is left without answers", async () => {
    await openAndLeaveWizard("Take", []);
    await waitFor(() => expect(deletedIds).toEqual(["7"]));
  });
});
