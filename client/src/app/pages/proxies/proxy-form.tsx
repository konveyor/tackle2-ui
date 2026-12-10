import { useMemo, useState } from "react";
import * as React from "react";
import { yupResolver } from "@hookform/resolvers/yup";
import { AxiosError } from "axios";
import { Controller, FormState, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  ActionGroup,
  Button,
  ButtonVariant,
  Form,
  Switch,
} from "@patternfly/react-core";
import spacing from "@patternfly/react-styles/css/utilities/Spacing/spacing";

import { Proxy } from "@app/api/models";
import SimpleSelect from "@app/components/FilterToolbar/components/SimpleSelect";
import {
  HookFormPFGroupController,
  HookFormPFTextArea,
  HookFormPFTextInput,
} from "@app/components/HookFormPFFields";
import { NotificationsContext } from "@app/components/NotificationsContext";
import { useFetchIdentities } from "@app/queries/identities";
import { useUpdateProxyMutation } from "@app/queries/proxies";
import {
  getAxiosErrorMessage,
  getToggleStatusFromErrors,
} from "@app/utils/utils";

import { useProxyFormValidationSchema } from "./proxies-validation-schema";

export interface ProxyFormValues {
  isHttpProxyEnabled: boolean;
  httpHost: string;
  httpPort: number | string;
  isHttpIdentityRequired: boolean;
  httpIdentity: string | null;
  isHttpsProxyEnabled: boolean;
  httpsHost: string;
  httpsPort: number | string;
  isHttpsIdentityRequired: boolean;
  httpsIdentity: string | null;
  excluded: string;
}

export interface ProxyFormProps {
  httpProxy?: Proxy;
  httpsProxy?: Proxy;
}

export const ProxyForm: React.FC<ProxyFormProps> = ({
  httpProxy,
  httpsProxy,
}) => {
  const { t } = useTranslation();
  const { pushNotification } = React.useContext(NotificationsContext);
  const [hasPartialSave, setHasPartialSave] = useState(false);

  const { identities } = useFetchIdentities();

  const identityOptions = identities
    .filter((i) => i.kind === "proxy")
    .map((identity) => ({
      value: identity?.name || "",
      label: identity?.name || "",
    }));

  const { handleSubmit, setValue, control, reset, getValues } =
    useForm<ProxyFormValues>({
      defaultValues: useMemo<ProxyFormValues>(
        () => ({
          // http
          isHttpProxyEnabled: httpProxy?.enabled === true,
          httpHost: httpProxy?.host || "",
          httpPort: httpProxy?.port || 8080,
          isHttpIdentityRequired: !!httpProxy?.identity?.name,
          httpIdentity: httpProxy?.identity?.name || null,
          // https
          isHttpsProxyEnabled: httpsProxy?.enabled === true,
          httpsHost: httpsProxy?.host || "",
          httpsPort: httpsProxy?.port || 8080,
          isHttpsIdentityRequired: !!httpsProxy?.identity?.name,
          httpsIdentity: httpsProxy?.identity?.name || null,
          excluded: Array.isArray(httpProxy?.excluded)
            ? httpProxy.excluded.join(",")
            : "",
        }),
        [httpProxy, httpsProxy]
      ),
      resolver: yupResolver(useProxyFormValidationSchema()),
      mode: "all",
    });

  const [
    isHttpProxyEnabled,
    isHttpsProxyEnabled,
    isHttpIdentityRequired,
    isHttpsIdentityRequired,
  ] = useWatch({
    control,
    name: [
      "isHttpProxyEnabled",
      "isHttpsProxyEnabled",
      "isHttpIdentityRequired",
      "isHttpsIdentityRequired",
    ],
  });

  const { mutateAsync: submitProxies } = useUpdateProxyMutation();

  const httpValuesHaveUpdate = (values: ProxyFormValues, httpProxy: Proxy) => {
    if (httpProxy.host === "" && values.isHttpProxyEnabled) {
      return true;
    }
    return (
      values.isHttpProxyEnabled !== httpProxy.enabled ||
      values.excluded !== httpProxy.excluded.join() ||
      values.httpHost !== httpProxy.host ||
      values.httpIdentity !== (httpProxy.identity?.name ?? null) ||
      parseInt(values.httpPort as string, 10) !== httpProxy.port
    );
  };

  const httpsValuesHaveUpdate = (
    values: ProxyFormValues,
    httpsProxy: Proxy
  ) => {
    if (httpsProxy.host === "" && values.isHttpsProxyEnabled) {
      return true;
    }
    return (
      values.isHttpsProxyEnabled !== httpsProxy.enabled ||
      values.excluded !== httpsProxy.excluded.join() ||
      values.httpsHost !== httpsProxy.host ||
      values.httpsIdentity !== (httpsProxy.identity?.name ?? null) ||
      parseInt(values.httpsPort as string, 10) !== httpsProxy.port
    );
  };

  const saveProxies = async (submittedValues: ProxyFormValues) => {
    const updateHttp =
      httpProxy && httpValuesHaveUpdate(submittedValues, httpProxy);
    const updateHttps =
      httpsProxy && httpsValuesHaveUpdate(submittedValues, httpsProxy);
    if (!updateHttp && !updateHttps) {
      setHasPartialSave(false);
      return;
    }

    const updates: Proxy[] = [];
    const excluded = submittedValues.excluded.split(",");
    if (updateHttp) {
      const identity = identities.find(
        (i) => i.name === submittedValues.httpIdentity
      );
      updates.push({
        kind: "http",
        excluded,
        host: submittedValues.httpHost,
        port: parseInt(submittedValues.httpPort as string, 10),
        enabled: submittedValues.isHttpProxyEnabled,
        id: httpProxy.id,
        ...(identity && { identity: { id: identity.id, name: identity.name } }),
      });
    }
    if (updateHttps) {
      const identity = identities.find(
        (i) => i.name === submittedValues.httpsIdentity
      );
      updates.push({
        kind: "https",
        excluded,
        host: submittedValues.httpsHost,
        port: parseInt(submittedValues.httpsPort as string, 10),
        enabled: submittedValues.isHttpsProxyEnabled,
        id: httpsProxy.id,
        ...(identity && { identity: { id: identity.id, name: identity.name } }),
      });
    }

    const results = await submitProxies(updates);
    let successes = 0;
    for (const result of results) {
      if (result.status === "fulfilled") {
        successes++;
      } else {
        pushNotification({
          title: getAxiosErrorMessage(result.reason as AxiosError),
          variant: "danger",
        });
      }
    }
    if (successes !== results.length) {
      // A partial save can change the server even if the draft returns to its old defaults.
      if (successes > 0) {
        setHasPartialSave(true);
      }
      return;
    }

    setHasPartialSave(false);
    reset(submittedValues, {
      keepValues: true,
      keepErrors: true,
      keepTouched: true,
      keepFieldsRef: true,
    });
    pushNotification({
      title: t("toastr.success.save", { type: t("terms.proxyConfig") }),
      variant: "success",
    });
  };

  const onSubmit = (event: React.FormEvent) => {
    // Capture the raw field values before validation (Yup casts ports to strings).
    const submittedValues = getValues();
    return handleSubmit(() => saveProxies(submittedValues))(event);
  };

  return (
    <Form className={spacing.mMd} onSubmit={onSubmit}>
      <Controller
        control={control}
        name="isHttpProxyEnabled"
        render={({ field: { onChange, value, name, ref } }) => (
          <Switch
            id="httpProxy"
            name={name}
            className={value ? "http-proxy-checked" : "http-proxy-unchecked"}
            label="HTTP proxy"
            isChecked={value}
            onChange={(_, checked) => onChange(checked)}
            ref={ref}
          />
        )}
      />
      {isHttpProxyEnabled && (
        <div className={spacing.mlLg}>
          <HookFormPFTextInput
            control={control}
            name="httpHost"
            label="HTTP proxy host"
            fieldId="httpHost"
            isRequired
            className={spacing.mMd}
          />
          <HookFormPFTextInput
            control={control}
            name="httpPort"
            label="HTTP proxy port"
            fieldId="port"
            isRequired
            type="integer"
            className={spacing.mMd}
          />
          <Controller
            control={control}
            name="isHttpIdentityRequired"
            render={({ field: { onChange, value, name, ref } }) => (
              <Switch
                id="http-identity-required"
                name={name}
                className={`${spacing.mMd} ${
                  value ? "http-identity-checked" : "http-identity-unchecked"
                }`}
                label="HTTP proxy credentials"
                isChecked={value}
                onChange={(_, checked) => {
                  onChange(checked);
                  if (!checked) {
                    setValue("httpIdentity", null, { shouldDirty: true });
                  }
                }}
                ref={ref}
              />
            )}
          />
          {isHttpIdentityRequired && (
            <HookFormPFGroupController
              control={control}
              name="httpIdentity"
              label="HTTP proxy credentials"
              className={spacing.mMd}
              fieldId="httpIdentity"
              isRequired
              renderInput={({
                field: { onChange, value },
                fieldState: { isDirty, error, isTouched },
              }) => (
                <SimpleSelect
                  toggleId="http-proxy-credentials-select-toggle"
                  ariaLabel="HTTP proxy credentials"
                  value={value || undefined}
                  options={identityOptions}
                  isDisabled={!identityOptions.length}
                  onSelect={onChange}
                  toggleStatus={getToggleStatusFromErrors(
                    error,
                    isDirty,
                    isTouched
                  )}
                />
              )}
            />
          )}
        </div>
      )}
      <Controller
        control={control}
        name="isHttpsProxyEnabled"
        render={({ field: { onChange, value, name, ref } }) => (
          <Switch
            id="httpsProxy"
            name={name}
            className={value ? "https-proxy-checked" : "https-proxy-unchecked"}
            label="HTTPS proxy"
            isChecked={value}
            onChange={(_, checked) => onChange(checked)}
            ref={ref}
          />
        )}
      />
      {isHttpsProxyEnabled && (
        <div className={spacing.mlLg}>
          <HookFormPFTextInput
            control={control}
            label="HTTPS proxy host"
            fieldId="httpsHost"
            name="httpsHost"
            isRequired
            className={spacing.mMd}
          />
          <HookFormPFTextInput
            control={control}
            label="HTTPS proxy port"
            fieldId="port"
            name="httpsPort"
            isRequired
            type="integer"
            className={spacing.mMd}
          />
          <Controller
            control={control}
            name="isHttpsIdentityRequired"
            render={({ field: { onChange, value, name, ref } }) => (
              <Switch
                id="https-identity-required"
                name={name}
                className={`${spacing.mMd} ${
                  value ? "https-identity-checked" : "https-identity-unchecked"
                }`}
                label="HTTPS proxy credentials"
                isChecked={value}
                onChange={(_, checked) => {
                  onChange(checked);
                  if (!checked) {
                    setValue("httpsIdentity", null, { shouldDirty: true });
                  }
                }}
                ref={ref}
              />
            )}
          />
          {isHttpsIdentityRequired && (
            <HookFormPFGroupController
              control={control}
              name="httpsIdentity"
              label="HTTPS proxy credentials"
              fieldId="httpsIdentity"
              isRequired
              className={spacing.mMd}
              renderInput={({
                field: { onChange, value },
                fieldState: { isDirty, error, isTouched },
              }) => (
                <SimpleSelect
                  toggleId="https-proxy-credentials-select-toggle"
                  ariaLabel="HTTPS proxy credentials"
                  value={value ? value : undefined}
                  options={identityOptions}
                  isDisabled={!identityOptions.length}
                  onSelect={onChange}
                  toggleStatus={getToggleStatusFromErrors(
                    error,
                    isDirty,
                    isTouched
                  )}
                />
              )}
            />
          )}
        </div>
      )}
      {(isHttpProxyEnabled || isHttpsProxyEnabled) && (
        <HookFormPFTextArea
          control={control}
          name="excluded"
          label="Excluded"
          fieldId="excluded"
          placeholder="*.example.com, *.example2.com"
        />
      )}
      <FormState
        control={control}
        render={({ isSubmitting, isValidating, isValid, isDirty }) => (
          <ActionGroup>
            <Button
              type="submit"
              id="submit"
              aria-label="submit"
              variant={ButtonVariant.primary}
              isDisabled={
                !isValid ||
                isSubmitting ||
                isValidating ||
                (!isDirty && !hasPartialSave)
              }
            >
              {httpProxy || httpsProxy ? "Save" : "Update"}
            </Button>
          </ActionGroup>
        )}
      />
    </Form>
  );
};
