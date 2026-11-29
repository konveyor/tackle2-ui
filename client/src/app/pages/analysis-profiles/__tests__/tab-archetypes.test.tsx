import { Archetype } from "@app/api/models";
import { useFetchArchetypes } from "@app/queries/archetypes";
import { render, screen } from "@app/test-config/test-utils";

import { TabArchetypes } from "../components/tab-archetypes";

jest.mock("@app/queries/archetypes", () => ({
  useFetchArchetypes: jest.fn(),
}));

const mockFetch = (archetypes: Archetype[], isFetching = false) =>
  (useFetchArchetypes as jest.Mock).mockReturnValue({ archetypes, isFetching });

const profile = { id: 5, name: "scan-profile" } as never;

describe("TabArchetypes", () => {
  it("lists the archetypes and target profiles that use the analysis profile", () => {
    mockFetch([
      {
        id: 1,
        name: "Legacy Java",
        profiles: [
          {
            id: 10,
            name: "tp-one",
            generators: [],
            analysisProfile: { id: 5, name: "scan-profile" },
          },
          {
            id: 11,
            name: "tp-two",
            generators: [],
            analysisProfile: { id: 5, name: "scan-profile" },
          },
        ],
      },
      {
        id: 2,
        name: "Other",
        profiles: [
          {
            id: 20,
            name: "tp-x",
            generators: [],
            analysisProfile: { id: 9, name: "x" },
          },
        ],
      },
    ] as unknown as Archetype[]);

    render(<TabArchetypes analysisProfile={profile} />);

    expect(screen.getByText("Legacy Java")).toBeInTheDocument();
    expect(screen.getByText("tp-one, tp-two")).toBeInTheDocument();
    expect(screen.queryByText("Other")).not.toBeInTheDocument();
  });

  it("shows an empty state when nothing references the analysis profile", () => {
    mockFetch([
      { id: 2, name: "Other", profiles: [] },
    ] as unknown as Archetype[]);

    render(<TabArchetypes analysisProfile={profile} />);

    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(
      screen.getByText("message.analysisProfileNotUsedTitle")
    ).toBeInTheDocument();
  });
});
