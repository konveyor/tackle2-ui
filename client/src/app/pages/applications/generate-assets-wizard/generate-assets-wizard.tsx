import * as React from "react";
import { group } from "radash";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import {
  Button,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  Wizard,
  WizardHeader,
  WizardStep,
} from "@patternfly/react-core";

import { Paths } from "@app/Paths";
import { NotificationsContext } from "@app/components/NotificationsContext";
import { formatPath, universalComparator } from "@app/utils/utils";

import { DecoratedApplication } from "../useDecoratedApplications";

import { AdvancedOptions } from "./step-advanced-options";
import { CaptureParameters } from "./step-capture-parameters";
import { Review } from "./step-review";
import { SelectTargetProfile } from "./step-select-target-profile";
import { useStartApplicationAssetGeneration } from "./useStartApplicationAssetGeneration";
import { useWizardReducer } from "./useWizardReducer";

export const GenerateAssetsWizard: React.FC<IGenerateAssetsWizard> = ({
  isOpen,
  ...props
}) => {
  if (!isOpen) {
    return null;
  }

  return (
    <GenerateAssetsWizardInner
      key={isOpen ? "open" : "closed"}
      isOpen={isOpen}
      {...props}
    />
  );
};

interface IGenerateAssetsWizard {
  application?: DecoratedApplication;
  onClose: () => void;
  isOpen: boolean;
}

const GenerateAssetsWizardInner: React.FC<IGenerateAssetsWizard> = ({
  application,
  onClose,
  isOpen,
}: IGenerateAssetsWizard) => {
  const { t } = useTranslation();
  const { pushNotification } = React.useContext(NotificationsContext);
  const { submitTasks } = useStartApplicationAssetGeneration();
  const { state, setProfile, setParameters, setAdvancedOptions, reset } =
    useWizardReducer();

  // TODO: Capture notReady when bulk generate assets is implemented
  const { ready = [] } = group([application].filter(Boolean), (app) =>
    (app?.isReadyForGenerateAssets ?? false) ? "ready" : "notReady"
  );

  const handleCancel = () => {
    reset();
    onClose();
  };

  const submitTasksAndSaveResults = async () => {
    if (
      ready.length === 0 ||
      !state.profile ||
      !state.parameters.isValid ||
      !state.advancedOptions.isValid
    ) {
      return;
    }

    const { success, failure } = await submitTasks(
      ready,
      state.profile,
      state.parameters.parameters,
      state.advancedOptions.renderTemplates
    );

    if (success.length > 0) {
      const taskIds = success
        .map((result) => result.task.id)
        .sort(universalComparator);
      pushNotification({
        title: t("generateAssetsWizard.toast.submittedOk"),
        message: (
          <>
            Task IDs:{" "}
            {taskIds.map((taskId, index) => (
              <React.Fragment key={taskId}>
                {index > 0 && ", "}
                <Link to={formatPath(Paths.taskDetails, { taskId })}>
                  {taskId}
                </Link>
              </React.Fragment>
            ))}
          </>
        ),
        variant: "info",
      });
    }

    if (failure.length > 0) {
      pushNotification({
        title: t("generateAssetsWizard.toast.submittedFailed"),
        message: `Applications: ${failure
          .map((result) => result.application.name)
          .sort(universalComparator)
          .join(", ")}`,
        variant: "danger",
      });
    }

    handleCancel();
  };

  if (ready.length === 0) {
    return (
      <Modal isOpen={isOpen} variant="medium" onClose={handleCancel}>
        <ModalHeader title={t("generateAssetsWizard.title")} />
        <ModalBody>{t("generateAssetsWizard.noApplicationsReady")}</ModalBody>
        <ModalFooter>
          <Button key="cancel" variant="link" onClick={handleCancel}>
            {t("actions.cancel")}
          </Button>
        </ModalFooter>
      </Modal>
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      variant="large"
      aria-label={t("generateAssetsWizard.title")}
      onEscapePress={handleCancel}
    >
      <Wizard
        onClose={handleCancel}
        header={
          <WizardHeader
            onClose={handleCancel}
            title={t("generateAssetsWizard.title")}
            description={t("generateAssetsWizard.description", {
              count: ready.length,
              first: ready?.[0].name ?? "",
            })}
          />
        }
        isVisitRequired
      >
        <WizardStep
          id="select-target-profile"
          name={t("generateAssetsWizard.selectTargetProfile.stepTitle")}
          footer={{
            nextButtonText: t("actions.next"),
            backButtonText: t("actions.back"),
            isNextDisabled: !state.profile,
          }}
        >
          <SelectTargetProfile
            applications={ready}
            onTargetProfileChanged={setProfile}
            initialTargetProfile={state.profile}
          />
        </WizardStep>

        <WizardStep
          id="capture-parameters"
          name={t("generateAssetsWizard.captureParameters.stepTitle")}
          footer={{
            nextButtonText: t("actions.next"),
            backButtonText: t("actions.back"),
            isNextDisabled: !state.parameters.isValid,
          }}
        >
          <CaptureParameters
            targetProfile={state.profile}
            onParametersChanged={setParameters}
            initialParameters={state.parameters}
          />
        </WizardStep>

        <WizardStep
          id="advanced-options"
          name={t("generateAssetsWizard.advancedOptions.stepTitle")}
          // Changing the target profile resets parameters; keep later steps
          // unreachable until the capture-parameters step revalidates them.
          isDisabled={!state.parameters.isValid}
          footer={{
            nextButtonText: t("actions.next"),
            backButtonText: t("actions.back"),
            isNextDisabled: !state.advancedOptions.isValid,
          }}
        >
          <AdvancedOptions
            onStateChanged={setAdvancedOptions}
            initialState={state.advancedOptions}
          />
        </WizardStep>

        <WizardStep
          id="review"
          name={t("generateAssetsWizard.review.stepTitle")}
          // Parameters must be valid and the Advanced options step must have
          // been visited since the last profile change, so a profile change
          // cannot enable this step early.
          isDisabled={
            !state.parameters.isValid || !state.advancedOptionsVisited
          }
          footer={{
            nextButtonText: t("actions.generateAssets"),
            backButtonText: t("actions.back"),
            isNextDisabled: !state.isReady,
            onNext: submitTasksAndSaveResults,
          }}
        >
          <Review
            applications={ready}
            targetProfile={state.profile!}
            parameters={state.parameters}
            advancedOptions={state.advancedOptions}
          />
        </WizardStep>
      </Wizard>
    </Modal>
  );
};
