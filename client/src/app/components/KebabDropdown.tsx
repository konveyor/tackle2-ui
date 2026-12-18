import { useState } from "react";
import * as React from "react";
import {
  Dropdown,
  DropdownList,
  MenuToggle,
  MenuToggleElement,
} from "@patternfly/react-core";
import { EllipsisVIcon } from "@patternfly/react-icons";

export interface IKebabDropdownProps {
  dropdownItems?: React.ReactNode[];
  ariaLabel?: string;
}

export const KebabDropdown: React.FC<IKebabDropdownProps> = ({
  dropdownItems,
  ariaLabel,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dropdown
      popperProps={{ position: "right" }}
      isOpen={isOpen}
      onOpenChange={(isOpen) => setIsOpen(isOpen)}
      onSelect={() => {
        // Delay closing to allow DropdownItem onClick handlers to execute first
        // This ensures callbacks like delete confirmation dialogs can be triggered
        setTimeout(() => setIsOpen(false), 0);
      }}
      shouldFocusToggleOnSelect
      toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
        <MenuToggle
          ref={toggleRef}
          isExpanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          variant="plain"
          aria-label={ariaLabel || "Table toolbar actions kebab toggle"}
          isDisabled={!dropdownItems || dropdownItems.length === 0}
        >
          <EllipsisVIcon aria-hidden="true" />
        </MenuToggle>
      )}
    >
      <DropdownList>{dropdownItems}</DropdownList>
    </Dropdown>
  );
};
