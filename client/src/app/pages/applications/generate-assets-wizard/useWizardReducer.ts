import { useCallback, useRef } from "react";
import { produce } from "immer";
import { useImmerReducer } from "use-immer";

import { TargetProfile } from "@app/api/models";

import { AdvancedOptionsState } from "./step-advanced-options";
import { ParameterState } from "./step-capture-parameters";

export interface WizardState {
  profile?: TargetProfile;
  parameters: ParameterState;
  advancedOptions: AdvancedOptionsState;
  /** True once the Advanced options step was visited for the current profile. */
  advancedOptionsVisited: boolean;
  isReady: boolean;
}

const INITIAL_WIZARD_STATE: WizardState = {
  profile: undefined,
  parameters: {
    isValid: false,
    parametersRequired: false,
  },
  advancedOptions: {
    isValid: true,
    renderTemplates: true,
  },
  advancedOptionsVisited: false,
  isReady: false,
};

type WizardAction =
  | { type: "SET_PROFILE"; payload: TargetProfile }
  | { type: "SET_PARAMETERS"; payload: ParameterState }
  | { type: "SET_ADVANCED_OPTIONS"; payload: AdvancedOptionsState }
  | { type: "RESET"; payload: WizardState };

const wizardReducer = (
  draft: WizardState,
  action?: WizardAction
): WizardState | void => {
  if (action) {
    switch (action.type) {
      case "SET_PROFILE":
        // Parameters and the Advanced-visited flag belong to the previous
        // profile's generators. Reset both when the profile changes so the
        // capture step re-seeds defaults for the new profile and Review cannot
        // submit stale keys/values. The profile rows are clickable and can fire
        // this action again with the current profile; keep the values then.
        if (draft.profile?.id !== action.payload.id) {
          draft.parameters = {
            isValid: false,
            parametersRequired: false,
          };
          draft.advancedOptionsVisited = false;
        }
        draft.profile = action.payload;
        break;
      case "SET_PARAMETERS":
        draft.parameters = action.payload;
        break;
      case "SET_ADVANCED_OPTIONS":
        draft.advancedOptions = action.payload;
        draft.advancedOptionsVisited = true;
        break;
      case "RESET":
        return action.payload;
    }
  }

  // Validate and update isReady state after any change
  draft.isReady =
    !!draft.profile &&
    draft.parameters.isValid &&
    draft.advancedOptions.isValid;
};

export type InitialStateRecipe = (draftInitialState: WizardState) => void;

const useImmerInitialState = (
  initialRecipe?: InitialStateRecipe
): WizardState => {
  const initialRef = useRef<WizardState | null>(null);
  if (initialRef.current === null) {
    initialRef.current = produce(INITIAL_WIZARD_STATE, (draft) => {
      initialRecipe?.(draft);
      wizardReducer(draft);
    });
  }

  return initialRef.current;
};

export const useWizardReducer = (init?: InitialStateRecipe) => {
  // Ref: https://18.react.dev/reference/react/useReducer#avoiding-recreating-the-initial-state
  // Allow RESET to have the same semantics as useReducer()'s initialState argument by just
  // calculating the initial state once and storing it in a ref.
  const firstInitialState = useImmerInitialState(init);

  const [state, dispatch] = useImmerReducer(wizardReducer, firstInitialState);

  // Create stable callbacks using useCallback
  const setProfile = useCallback(
    (profile: TargetProfile) => {
      dispatch({ type: "SET_PROFILE", payload: profile });
    },
    [dispatch]
  );

  const setParameters = useCallback(
    (parameters: ParameterState) => {
      dispatch({ type: "SET_PARAMETERS", payload: parameters });
    },
    [dispatch]
  );

  const setAdvancedOptions = useCallback(
    (advancedOptions: AdvancedOptionsState) => {
      dispatch({ type: "SET_ADVANCED_OPTIONS", payload: advancedOptions });
    },
    [dispatch]
  );

  const reset = useCallback(() => {
    dispatch({ type: "RESET", payload: firstInitialState });
  }, [firstInitialState, dispatch]);

  return {
    state,
    setProfile,
    setParameters,
    setAdvancedOptions,
    reset,
  };
};
