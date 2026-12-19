import { HttpResponse, http } from "msw/http";
import { MemoryRouter, Route, Routes } from "react-router";

import { Paths } from "@app/Paths";
import { render, screen, waitFor } from "@app/test-config/test-utils";
import { server } from "@mocks/server";

import { AffectedApplicationsPage } from "./affected-applications-page";

jest.mock("react-router", () => jest.requireActual("react-router"));
jest.mock("react-markdown", () => () => null);
jest.mock("@app/components/code-snip-viewer", () => ({
  IncidentCodeSnipViewer: () => null,
}));

describe("Affected applications required issue filters", () => {
  it.each([
    "/missing",
    "/issues/all/%20/rule/affected-applications",
    "/issues/all/ruleset/%20/affected-applications",
    "/issues/all/ruleset/%E0%A4%A/affected-applications",
  ])(
    "redirects invalid params without an unfiltered request: %s",
    async (path) => {
      const request = jest.fn();
      server.use(
        http.get("/hub/*", () => {
          request();
          return HttpResponse.json([]);
        })
      );

      render(
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route
              path={Paths.issuesAllAffectedApplications}
              element={<AffectedApplicationsPage />}
            />
            <Route path="/missing" element={<AffectedApplicationsPage />} />
            <Route path={Paths.issuesAllTab} element={<h1>All issues</h1>} />
          </Routes>
        </MemoryRouter>
      );

      expect(
        await screen.findByRole("heading", { name: "All issues" })
      ).toBeInTheDocument();
      expect(request).not.toHaveBeenCalled();
    }
  );

  it.each(["Progress 100%", "literal %20"])(
    "preserves the decoded name %s in required API filters",
    async (name) => {
      const filters: string[] = [];
      server.use(
        http.get("/hub/*", ({ request }) => {
          filters.push(...new URL(request.url).searchParams.getAll("filter"));
          return HttpResponse.json([]);
        })
      );

      render(
        <MemoryRouter
          initialEntries={[
            `/issues/all/${encodeURIComponent(name)}/${encodeURIComponent(name)}/affected-applications`,
          ]}
        >
          <Routes>
            <Route
              path={Paths.issuesAllAffectedApplications}
              element={<AffectedApplicationsPage />}
            />
          </Routes>
        </MemoryRouter>
      );
      await waitFor(() => {
        expect(filters.join(",")).toContain(`insight.ruleset="${name}"`);
        expect(filters.join(",")).toContain(`insight.rule="${name}"`);
      });
    }
  );
});
