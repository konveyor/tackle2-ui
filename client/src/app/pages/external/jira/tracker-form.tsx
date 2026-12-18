import { useState } from "react";
import * as React from "react";
import { yupResolver } from "@hookform/resolvers/yup";
import { AxiosError } from "axios";
import { FormState, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import * as yup from "yup";
import {
  ActionGroup,
  Alert,
  Button,
  ButtonVariant,
  Form,
  Popover,
  PopoverPosition,
  Switch,
} from "@patternfly/react-core";
import { QuestionCircleIcon } from "@patternfly/react-icons";
import spacing from "@patternfly/react-styles/css/utilities/Spacing/spacing";

import "./tracker-form.css";
import { IdentityKind, IssueManagerKind, New, Tracker } from "@app/api/models";
import { FilterSelectOptionProps } from "@app/components/FilterToolbar/FilterToolbar";
import TypeaheadSelect from "@app/components/FilterToolbar/components/TypeaheadSelect";
import {
  HookFormPFGroupController,
  HookFormPFTextInput,
} from "@app/components/HookFormPFFields";
import { NotificationsContext } from "@app/components/NotificationsContext";
import { useFetchIdentities } from "@app/queries/identities";
import {
  useCreateTrackerMutation,
  useFetchTrackers,
  useUpdateTrackerMutation,
} from "@app/queries/trackers";
import { IssueManagerOptions } from "@app/utils/model-utils";
import {
  duplicateNameCheck,
  getAxiosErrorMessage,
  standardStrictURLRegex,
} from "@app/utils/utils";
const supportedIdentityKindByIssueManagerKind: Record<
  IssueManagerKind,
  IdentityKind[]
> = {
  "jira-cloud": ["basic-auth"],
  "jira-onprem": ["basic-auth", "bearer"],
};

interface FormValues {
  name: string;
  url: string;
  kind?: IssueManagerKind;
  credentialName: string;
  insecure: boolean;
}

export interface TrackerFormProps {
  onClose: () => void;
  addUpdatingTrackerId: (id: number) => void;
  tracker?: Tracker;
}

export const TrackerForm: React.FC<TrackerFormProps> = ({
  tracker,
  onClose,
  addUpdatingTrackerId,
}) => {
  const { t } = useTranslation();

  const [axiosError, setAxiosError] = useState<AxiosError>();

  const { trackers: trackers } = useFetchTrackers();
  const { identities } = useFetchIdentities();

  const { pushNotification } = React.useContext(NotificationsContext);

  const onCreateTrackerSuccess = (tracker: Tracker) => {
    pushNotification({
      title: t("toastr.success.save", {
        type: t("terms.instance"),
      }),
      variant: "success",
    });

    addUpdatingTrackerId(tracker.id);
    onClose();
  };

  const onUpdateTrackerSuccess = (tracker: Tracker) => {
    pushNotification({
      title: t("toastr.success.save", {
        type: t("terms.instance"),
      }),
      variant: "success",
    });

    addUpdatingTrackerId(tracker.id);
    onClose();
  };

  const onCreateUpdatetrackerError = (error: AxiosError) => {
    setAxiosError(error);
  };

  const { mutate: createTracker, isLoading: isCreating } =
    useCreateTrackerMutation(
      onCreateTrackerSuccess,
      onCreateUpdatetrackerError
    );

  const { mutate: updateTracker, isLoading: isUpdating } =
    useUpdateTrackerMutation(
      onUpdateTrackerSuccess,
      onCreateUpdatetrackerError
    );

  const onSubmit = (formValues: FormValues) => {
    const matchingCredential = identities.find(
      (identity) => formValues?.credentialName === identity.name
    );

    const payload: New<Tracker> = {
      name: formValues.name.trim(),
      url: formValues.url.trim(),
      kind: formValues.kind!,
      message: "",
      connected: false,
      identity: matchingCredential
        ? { id: matchingCredential.id, name: matchingCredential.name }
        : undefined,
      insecure: formValues.insecure,
    };
    if (tracker) {
      updateTracker({ id: tracker.id, ...payload });
    } else {
      createTracker(payload);
    }
  };

  const standardStrictURL = new RegExp(standardStrictURLRegex);

  const validationSchema: yup.SchemaOf<FormValues> = yup.object().shape({
    name: yup
      .string()
      .min(3, t("validation.minLength", { length: 3 }))
      .max(120, t("validation.maxLength", { length: 120 }))
      .test(
        "Duplicate name",
        "An identity with this name already exists. Use a different name.",
        (value) => duplicateNameCheck(trackers, tracker || null, value || "")
      )
      .required(t("validation.required")),
    url: yup
      .string()
      .max(250, t("validation.maxLength", { length: 250 }))
      .matches(
        standardStrictURL,
        "Enter a valid URL. Note that a cloud instance or most public instances will require the use of HTTPS."
      )
      .required(t("validation.required")),
    kind: yup.mixed<IssueManagerKind>().required(),
    credentialName: yup.string().required(),
    insecure: yup.boolean().required(),
  });

  const { handleSubmit, control } = useForm<FormValues>({
    defaultValues: {
      name: tracker?.name || "",
      url: tracker?.url || "",
      kind: tracker?.kind,
      credentialName: tracker?.identity?.name || "",
      insecure: tracker?.insecure || false,
    },
    resolver: yupResolver(validationSchema),
    mode: "all",
  });

  const kind = useWatch({ control, name: "kind" });

  const identityOptions = (
    kind?: IssueManagerKind
  ): FilterSelectOptionProps[] => {
    const identityKinds = kind
      ? supportedIdentityKindByIssueManagerKind[kind]
      : [];
    return identities
      .filter((identity) =>
        identity.kind ? identityKinds.includes(identity.kind) : false
      )
      .map((identity) => ({
        value: identity.name,
        label: identity.name,
      }));
  };

  return (
    <Form onSubmit={handleSubmit(onSubmit)}>
      {axiosError && (
        <Alert
          variant="danger"
          isInline
          title={getAxiosErrorMessage(axiosError)}
        />
      )}
      <HookFormPFTextInput
        control={control}
        name="name"
        label="Instance name"
        fieldId="name"
        isRequired
      />
      <HookFormPFTextInput
        control={control}
        name="url"
        label="URL"
        fieldId="url"
        isRequired
      />
      <HookFormPFGroupController
        control={control}
        name="kind"
        label="Instance type"
        fieldId="type-select"
        isRequired
        renderInput={({ field: { value, name, onChange } }) => (
          <TypeaheadSelect
            toggleId="type-select-toggle"
            placeholderText={t("composed.selectMany", {
              what: t("terms.instanceType").toLowerCase(),
            })}
            toggleAriaLabel="Type select dropdown toggle"
            ariaLabel={name}
            value={value}
            options={IssueManagerOptions}
            onSelect={onChange}
          />
        )}
      />
      <HookFormPFGroupController
        control={control}
        name="credentialName"
        label={t("terms.credentials")}
        fieldId="credentials-select"
        isRequired
        renderInput={({ field: { value, name, onChange } }) => (
          <TypeaheadSelect
            toggleId="credentials-select-toggle"
            placeholderText={t("composed.selectMany", {
              what: t("terms.credentials").toLowerCase(),
            })}
            toggleAriaLabel="Credentials select dropdown toggle"
            ariaLabel={name}
            value={value}
            options={identityOptions(kind)}
            onSelect={(selection) => onChange(selection ?? "")}
          />
        )}
      />
      <HookFormPFGroupController
        control={control}
        name="insecure"
        fieldId="insecure-switch"
        renderInput={({ field: { value, onChange } }) => (
          <span>
            <Switch
              id="insecure-switch"
              label="Enable insecure communication"
              aria-label="Insecure Communication"
              isChecked={value}
              onChange={onChange}
            />
            <Popover
              position={PopoverPosition.top}
              aria-label="insecure details"
              bodyContent={t("message.insecureTracker")}
              className="popover"
            >
              <span className={`${spacing.mlSm} pf-v6-c-icon pf-m-info`}>
                <QuestionCircleIcon />
              </span>
            </Popover>
          </span>
        )}
      />

      <FormState
        control={control}
        render={({ isSubmitting, isValidating, isValid, isDirty }) => (
          <ActionGroup>
            <Button
              type="submit"
              aria-label="submit"
              id="submit"
              variant={ButtonVariant.primary}
              isDisabled={
                !isValid ||
                isSubmitting ||
                isValidating ||
                isCreating ||
                isUpdating ||
                !isDirty
              }
            >
              {!tracker ? "Create" : "Save"}
            </Button>
            <Button
              type="button"
              id="cancel"
              aria-label="cancel"
              variant={ButtonVariant.link}
              isDisabled={isSubmitting || isValidating}
              onClick={onClose}
            >
              Cancel
            </Button>
          </ActionGroup>
        )}
      />
    </Form>
  );
};
