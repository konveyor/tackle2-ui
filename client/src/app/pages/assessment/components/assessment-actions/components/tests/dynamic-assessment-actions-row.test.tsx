import { MemoryRouter } from "react-router";

import {
  AssessmentStatus,
  AssessmentWithSectionOrder,
  Questionnaire,
} from "@app/api/models";
import { render, screen } from "@app/test-config/test-utils";

import DynamicAssessmentActionsRow from "../dynamic-assessment-actions-row";

const riskMessages = { green: "", red: "", unknown: "", yellow: "" };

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

const assessmentWithStatus = (
  status: AssessmentStatus
): AssessmentWithSectionOrder => ({
  id: 1,
  name: "assessment",
  description: "",
  application: { id: 1, name: "app" },
  questionnaire: { id: 1, name: "questionnaire" },
  status,
  risk: "unknown",
  thresholds: {},
  riskMessages,
  sections: [],
});

const renderRow = (assessment?: AssessmentWithSectionOrder) =>
  render(
    <MemoryRouter>
      <table>
        <tbody>
          <tr>
            <DynamicAssessmentActionsRow
              questionnaire={questionnaire}
              assessment={assessment}
              onOpenModal={jest.fn()}
            />
          </tr>
        </tbody>
      </table>
    </MemoryRouter>
  );

describe("DynamicAssessmentActionsRow", () => {
  it("shows Take when there is no assessment", () => {
    renderRow();
    expect(screen.getByRole("button", { name: "Take" })).toBeVisible();
  });

  it.each<[AssessmentStatus, string]>([
    // the hub reports "empty" when only auto-answered questions have an answer
    ["empty", "Continue"],
    ["started", "Continue"],
    ["complete", "Retake"],
  ])("for status %s shows %s", (status, action) => {
    renderRow(assessmentWithStatus(status));
    expect(screen.getByRole("button", { name: action })).toBeVisible();
  });
});
