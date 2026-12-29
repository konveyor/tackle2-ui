import { FC, MutableRefObject, Ref, useRef, useState } from "react";
import {
  MenuToggle,
  MenuToggleElement,
  MenuToggleProps,
  Select,
  SelectList,
  SelectOption,
} from "@patternfly/react-core";

import { FilterSelectOptionProps } from "../FilterToolbar";

interface SimpleSelectProps {
  isScrollable?: boolean;
  options: FilterSelectOptionProps[];
  value?: string;
  onSelect: (value: string) => void;
  placeholderText?: string;
  isDisabled?: boolean;
  isFullWidth?: boolean;
  ariaLabel?: string;
  toggleId: string;
  toggleAriaLabel?: string;
  toggleStatus?: MenuToggleProps["status"];
}

const SimpleSelect: FC<SimpleSelectProps> = ({
  isScrollable = true,
  options,
  value: selectedValue,
  onSelect,
  placeholderText = "Select...",
  isDisabled,
  isFullWidth = true,
  ariaLabel,
  toggleId,
  toggleAriaLabel,
  toggleStatus,
}) => {
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const toggleElementRef = useRef<MenuToggleElement | null>(null);

  const toggle = (toggleRef: Ref<MenuToggleElement>) => {
    const selectedOption = options.find(
      (option) => option.value === selectedValue
    );
    const displayText =
      selectedOption?.optionProps?.children ??
      selectedOption?.label ??
      (selectedValue || placeholderText); // empty string is often used as no selection

    return (
      <MenuToggle
        aria-label={toggleAriaLabel ?? ariaLabel}
        ouiaId={toggleId}
        ref={(element: MenuToggleElement | null) => {
          // Keep a local handle on the toggle so the menu can be rendered next to it
          // inside a dialog. PatternFly portals the menu to document.body by default,
          // which puts it outside a modal's focus trap and makes the arrow keys dead.
          toggleElementRef.current = element;
          if (typeof toggleRef === "function") {
            toggleRef(element);
          } else if (toggleRef) {
            (toggleRef as MutableRefObject<MenuToggleElement | null>).current =
              element;
          }
        }}
        onClick={() => {
          setIsFilterDropdownOpen(!isFilterDropdownOpen);
        }}
        isExpanded={isFilterDropdownOpen}
        isDisabled={isDisabled || options.length === 0}
        isFullWidth={isFullWidth}
        status={toggleStatus}
      >
        {displayText}
      </MenuToggle>
    );
  };
  return (
    <Select
      ouiaId={`${toggleId}-select`}
      isScrollable={isScrollable}
      aria-label={ariaLabel ?? toggleAriaLabel}
      toggle={toggle}
      onOpenChange={(isOpen) => setIsFilterDropdownOpen(isOpen)}
      selected={selectedValue}
      onSelect={(_, value) => {
        onSelect(value as string);
        setIsFilterDropdownOpen(false);
      }}
      isOpen={isFilterDropdownOpen}
      shouldFocusToggleOnSelect
      popperProps={{
        appendTo: () =>
          (toggleElementRef.current?.closest(
            '[role="dialog"]'
          ) as HTMLElement | null) ?? document.body,
      }}
    >
      <SelectList id={`${toggleId}-listbox`}>
        {options.map(({ label, value, optionProps }) => (
          <SelectOption
            {...optionProps}
            key={value}
            value={value}
            isSelected={value === selectedValue}
          >
            {optionProps?.children ?? label ?? value}
          </SelectOption>
        ))}
      </SelectList>
    </Select>
  );
};

export default SimpleSelect;
