import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { Generator, TargetProfile } from "@app/api/models";
import { useFetchGenerators } from "@app/queries/generators";

import { CaptureParameters } from "../step-capture-parameters";

jest.mock("@app/queries/generators", () => ({
  useFetchGenerators: jest.fn(),
}));

const mockedUseFetchGenerators = useFetchGenerators as unknown as jest.Mock;

const targetProfile = {
  id: 1,
  name: "profile",
  generators: [{ id: 10, name: "gen" }],
} as TargetProfile;

const generator = {
  id: 10,
  kind: "kubernetes",
  name: "gen",
  params: {
    type: "object",
    properties: { region: { type: "string", default: "us" } },
  },
} as Generator;

const queryResult = (overrides: Record<string, unknown> = {}) => ({
  generators: [],
  isLoading: false,
  isSuccess: true,
  fetchError: undefined,
  refetch: jest.fn(),
  ...overrides,
});

const renderStep = () => {
  const onParametersChanged = jest.fn();
  render(
    <CaptureParameters
      targetProfile={targetProfile}
      onParametersChanged={onParametersChanged}
    />
  );
  return { onParametersChanged };
};

describe("CaptureParameters generator lookup", () => {
  // While the lookup is in flight the step must not be treated as a profile
  // without parameters, or the user could advance and submit without input.
  it("keeps the step invalid while the generators are loading", async () => {
    mockedUseFetchGenerators.mockReturnValue(
      queryResult({ isLoading: true, isSuccess: false })
    );
    const { onParametersChanged } = renderStep();

    // No polling: a settled error must stay visible so Retry is reachable.
    expect(mockedUseFetchGenerators).toHaveBeenCalledWith(false);

    await waitFor(() =>
      expect(onParametersChanged).toHaveBeenLastCalledWith(
        expect.objectContaining({ isValid: false })
      )
    );
    expect(
      screen.queryByText(
        "generateAssetsWizard.captureParameters.noParametersRequired"
      )
    ).not.toBeInTheDocument();
  });

  it("keeps the step invalid and offers a retry when the lookup fails", async () => {
    const refetch = jest.fn();
    mockedUseFetchGenerators.mockReturnValue(
      queryResult({ isSuccess: false, fetchError: new Error("boom"), refetch })
    );
    const { onParametersChanged } = renderStep();

    expect(
      screen.getByText(
        "generateAssetsWizard.captureParameters.generatorsFetchError"
      )
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", {
        name: "generateAssetsWizard.captureParameters.retry",
      })
    );
    expect(refetch).toHaveBeenCalled();

    await waitFor(() =>
      expect(onParametersChanged).toHaveBeenLastCalledWith(
        expect.objectContaining({ isValid: false })
      )
    );
  });

  it("allows the step once a profile without parameters resolves", async () => {
    mockedUseFetchGenerators.mockReturnValue(queryResult());
    const { onParametersChanged } = renderStep();

    await waitFor(() =>
      expect(onParametersChanged).toHaveBeenLastCalledWith(
        expect.objectContaining({ isValid: true, parametersRequired: false })
      )
    );
    expect(
      screen.getByText(
        "generateAssetsWizard.captureParameters.noParametersRequired"
      )
    ).toBeInTheDocument();
  });

  it("seeds the defaults once the generators resolve with parameters", async () => {
    mockedUseFetchGenerators.mockReturnValue(
      queryResult({ generators: [generator] })
    );
    const { onParametersChanged } = renderStep();

    await waitFor(() =>
      expect(onParametersChanged).toHaveBeenLastCalledWith(
        expect.objectContaining({
          isValid: true,
          parametersRequired: true,
          parameters: expect.objectContaining({ region: "us" }),
        })
      )
    );
  });
});
