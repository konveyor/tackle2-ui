import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";

import { AssessmentWithSectionOrder } from "@app/api/models";
import { render, screen } from "@app/test-config/test-utils";

import { AssessmentWizard } from "../assessment-wizard";

jest.mock(
  "../../assessment-stakeholders-form/assessment-stakeholders-form",
  () => ({
    AssessmentStakeholdersForm: () => null,
    combineAndGroupStakeholderRefs: () => [
      { id: 1, name: "Jane Doe", group: "Stakeholder" },
    ],
  })
);

const completeAssessment: AssessmentWithSectionOrder = {
  id: 1,
  name: "assessment",
  description: "",
  application: { id: 1, name: "app" },
  questionnaire: { id: 1, name: "questionnaire" },
  status: "complete",
  risk: "green",
  thresholds: {},
  riskMessages: { green: "", red: "", unknown: "", yellow: "" },
  stakeholders: [{ id: 1, name: "Jane Doe" }],
  sections: [
    {
      name: "Section 1",
      order: 1,
      comment: "initial note",
      questions: [
        {
          text: "Question 1",
          order: 1,
          sectionOrder: 1,
          answers: [{ order: 1, text: "Yes", risk: "green", selected: true }],
        },
      ],
    },
  ],
};

const yesNo = (selected: "Yes" | "No") => [
  {
    order: 1,
    text: "Yes",
    risk: "green" as const,
    selected: selected === "Yes",
  },
  { order: 2, text: "No", risk: "red" as const, selected: selected === "No" },
];

const sameQuestionInTwoSections: AssessmentWithSectionOrder = {
  ...completeAssessment,
  sections: [
    {
      name: "Section A",
      order: 1,
      questions: [
        {
          text: "Is there documentation?",
          order: 1,
          sectionOrder: 1,
          answers: yesNo("Yes"),
        },
      ],
    },
    {
      name: "Section B",
      order: 2,
      questions: [
        {
          text: "Is there documentation?",
          order: 1,
          sectionOrder: 2,
          answers: yesNo("No"),
        },
      ],
    },
  ],
};

describe("AssessmentWizard", () => {
  const originalScrollIntoView = Element.prototype.scrollIntoView;

  beforeAll(() => {
    // jsdom does not implement scrollIntoView
    Element.prototype.scrollIntoView = jest.fn();
  });

  afterAll(() => {
    Element.prototype.scrollIntoView = originalScrollIntoView;
  });

  it("enables the save buttons when only a section comment is changed", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AssessmentWizard assessment={completeAssessment} onClose={jest.fn()} />
      </MemoryRouter>
    );

    await user.click(
      await screen.findByRole("button", { name: "actions.next" })
    );

    const comments = await screen.findByRole("textbox", { name: "comments" });
    const save = screen.getByRole("button", { name: "actions.save" });
    const saveAndReview = screen.getByRole("button", {
      name: "actions.saveAndReview",
    });
    expect(comments).toHaveValue("initial note");
    expect(save).toBeDisabled();
    expect(saveAndReview).toBeDisabled();

    await user.type(comments, "!");
    expect(save).toBeEnabled();
    expect(saveAndReview).toBeEnabled();

    await user.type(comments, "{Backspace}");
    expect(comments).toHaveValue("initial note");
    expect(save).toBeDisabled();
    expect(saveAndReview).toBeDisabled();
  });

  it("loads each section's own answer when sections share a question text", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AssessmentWizard
          assessment={sameQuestionInTwoSections}
          onClose={jest.fn()}
        />
      </MemoryRouter>
    );

    await user.click(
      await screen.findByRole("button", { name: "actions.next" })
    );
    expect(await screen.findByRole("radio", { name: "Yes" })).toBeChecked();

    await user.click(screen.getByRole("button", { name: "actions.next" }));
    expect(await screen.findByRole("radio", { name: "No" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Yes" })).not.toBeChecked();
  });
});
