import { EventEmitter, once } from "node:events";

import { HttpResponse, http } from "msw/http";

import { Tracker } from "@app/api/models";
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@app/test-config/test-utils";
import { server } from "@mocks/server";

import { TrackerForm } from "./external/jira/tracker-form";
import { ExportForm } from "./migration-waves/components/export-form";

const tracker: Tracker = {
  id: 1,
  name: "Example tracker",
  url: "https://jira.example.com",
  kind: "jira-cloud",
  connected: true,
  message: "",
  insecure: false,
  identity: { id: 2, name: "Example credential" },
};

const selectOption = async (toggle: string, option: string) => {
  const button = screen.getByRole("button", { name: toggle });
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
  fireEvent.click(await screen.findByText(option));
};

const expectSingleSubmission = async (
  pending: EventEmitter,
  request: jest.Mock,
  onClose: jest.Mock
) => {
  const submit = screen.getByRole("button", { name: "submit" });
  try {
    await waitFor(() => expect(submit).toBeEnabled());
    fireEvent.click(submit);
    await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
    // Cancel is gated by form validation/submission, not by the mutation.
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "cancel" })).toBeEnabled()
    );
    expect(submit).toBeDisabled();
    fireEvent.click(submit);
    expect(onClose).not.toHaveBeenCalled();
  } finally {
    pending.emit("finish");
  }
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  expect(request).toHaveBeenCalledTimes(1);
};

beforeEach(() => {
  server.use(
    http.get("/hub/trackers", () => HttpResponse.json([tracker])),
    http.get("/hub/tickets", () => HttpResponse.json([])),
    http.get("/hub/identities", () =>
      HttpResponse.json([{ ...tracker.identity, kind: "basic-auth" }])
    )
  );
});

it.each(["create", "update"])(
  "does not submit Jira tracker %s twice",
  async (mode) => {
    const pending = new EventEmitter();
    const request = jest.fn();
    const onClose = jest.fn();
    const save = async () => {
      request();
      await once(pending, "finish");
      return HttpResponse.json(tracker);
    };
    server.use(
      http.post("/hub/trackers", save),
      http.put("/hub/trackers/1", save)
    );

    render(
      <TrackerForm
        tracker={mode === "update" ? tracker : undefined}
        onClose={onClose}
        addUpdatingTrackerId={jest.fn()}
      />
    );
    fireEvent.change(screen.getByRole("textbox", { name: /instance name/i }), {
      target: { value: "New tracker" },
    });
    if (mode === "create") {
      fireEvent.change(screen.getByRole("textbox", { name: /URL/i }), {
        target: { value: tracker.url },
      });
      await selectOption("Type select dropdown toggle", "Jira Cloud");
      await selectOption(
        "Credentials select dropdown toggle",
        "Example credential"
      );
    }
    await expectSingleSubmission(pending, request, onClose);
  }
);

it("does not export a migration-wave application twice", async () => {
  const pending = new EventEmitter();
  const request = jest.fn();
  const onClose = jest.fn();
  server.use(
    http.get("/hub/trackers/1/projects", () =>
      HttpResponse.json([{ id: "project", name: "Example project" }])
    ),
    http.get("/hub/trackers/1/projects/project/issuetypes", () =>
      HttpResponse.json([{ id: "task", name: "Task" }])
    ),
    http.post("/hub/tickets", async () => {
      request();
      await once(pending, "finish");
      return new HttpResponse(null, { status: 201 });
    })
  );

  render(
    <ExportForm
      applications={[{ id: 1, name: "Example application" }]}
      trackers={[tracker]}
      onClose={onClose}
    />
  );
  await selectOption("Type select dropdown toggle", "Jira Cloud");
  await selectOption("tracker select dropdown toggle", tracker.name);
  await selectOption("project select dropdown toggle", "Example project");
  await selectOption("issue-type select dropdown toggle", "Task");
  await expectSingleSubmission(pending, request, onClose);
});
