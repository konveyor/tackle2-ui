import { FC } from "react";
import { useTranslation } from "react-i18next";

import { FilterSelectOptionProps } from "@app/components/FilterToolbar/FilterToolbar";

import TypeaheadSelect from "./FilterToolbar/components/TypeaheadSelect";

interface BooleanSelectProps {
  id: string;
  value?: boolean;
  onChange: (value: boolean | undefined) => void;
  isDisabled?: boolean;
  ariaLabel?: string;
  placeholderText?: string;
}

/**
 * Clearable true/false dropdown shared by the generator authoring form and the
 * schema-defined fields, so the options and labels live in one place.
 */
export const BooleanSelect: FC<BooleanSelectProps> = ({
  id,
  value,
  onChange,
  isDisabled,
  ariaLabel,
  placeholderText,
}) => {
  const { t } = useTranslation();
  const options: FilterSelectOptionProps[] = [
    { value: "true", label: t("generatorParameters.true") },
    { value: "false", label: t("generatorParameters.false") },
  ];

  return (
    <TypeaheadSelect
      toggleId={id}
      toggleAriaLabel={ariaLabel}
      ariaLabel={ariaLabel}
      isDisabled={isDisabled}
      value={typeof value === "boolean" ? String(value) : undefined}
      options={options}
      placeholderText={
        placeholderText ??
        t("composed.selectOne", { what: t("terms.value").toLowerCase() })
      }
      onSelect={(selection) =>
        onChange(
          selection === "true"
            ? true
            : selection === "false"
              ? false
              : undefined
        )
      }
    />
  );
};
