import "@testing-library/jest-dom";
import { HttpResponse, http } from "msw/http";
import { MemoryRouter } from "react-router";

import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@app/test-config/test-utils";
import { server } from "@mocks/server";

import { MigrationTargets } from "../migration-targets";

const customTarget = {
  id: 42,
  name: "my-custom-target",
  description: "A custom target",
  custom: true,
  provider: "Java",
  ruleset: { id: 1, name: "my-custom-target" },
};

describe("Component: migration-targets delete confirmation", () => {
  const deleteHandler = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    server.use(
      http.get("/hub/targets", () => HttpResponse.json([customTarget])),
      http.get("/hub/settings/ui.target.order", () => HttpResponse.json([42])),
      http.put(
        "/hub/settings/ui.target.order",
        () => new HttpResponse(null, { status: 204 })
      ),
      http.delete("/hub/targets/42", () => {
        deleteHandler();
        return new HttpResponse(null, { status: 204 });
      })
    );
  });

  const openDeleteDialog = async () => {
    render(
      <MemoryRouter>
        <MigrationTargets />
      </MemoryRouter>
    );
    const kebab = await screen.findByRole("button", { name: /kebab toggle/i });
    fireEvent.click(kebab);
    fireEvent.click(
      await screen.findByRole("menuitem", { name: "actions.delete" })
    );
    return await screen.findByRole("dialog");
  };

  it("asks for confirmation instead of deleting right away", async () => {
    const dialog = await openDeleteDialog();

    expect(
      within(dialog).getByText("dialog.title.deleteWithName")
    ).toBeInTheDocument();
    expect(deleteHandler).not.toHaveBeenCalled();
  });

  it("does not delete the target when the dialog is cancelled", async () => {
    const dialog = await openDeleteDialog();

    fireEvent.click(
      within(dialog).getByRole("button", { name: "actions.cancel" })
    );

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(deleteHandler).not.toHaveBeenCalled();
  });

  it("deletes the target once the dialog is confirmed", async () => {
    const dialog = await openDeleteDialog();

    fireEvent.click(
      within(dialog).getByRole("button", { name: "actions.delete" })
    );

    await waitFor(() => expect(deleteHandler).toHaveBeenCalledTimes(1));
  });
});
