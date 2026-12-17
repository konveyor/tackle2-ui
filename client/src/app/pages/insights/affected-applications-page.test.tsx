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

describe("Affected applications required insight filters", () => {
  it.each([
    "/missing",
    "/insights/all/%20/rule/affected-applications",
    "/insights/all/ruleset/%20/affected-applications",
    "/insights/all/ruleset/%E0%A4%A/affected-applications",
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
              path={Paths.insightsAllAffectedApplications}
              element={<AffectedApplicationsPage />}
            />
            <Route path="/missing" element={<AffectedApplicationsPage />} />
            <Route
              path={Paths.insightsAllTab}
              element={<h1>All insights</h1>}
            />
          </Routes>
        </MemoryRouter>
      );

      expect(
        await screen.findByRole("heading", { name: "All insights" })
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
            `/insights/all/${encodeURIComponent(name)}/${encodeURIComponent(name)}/affected-applications`,
          ]}
        >
          <Routes>
            <Route
              path={Paths.insightsAllAffectedApplications}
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
