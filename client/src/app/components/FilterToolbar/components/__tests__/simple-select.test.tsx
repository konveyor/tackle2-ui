import "@testing-library/jest-dom";
import userEvent from "@testing-library/user-event";
import { Modal, ModalBody } from "@patternfly/react-core";

import { render, screen } from "@app/test-config/test-utils";

import SimpleSelect from "../SimpleSelect";

const options = [
  { value: "alpha", label: "Alpha" },
  { value: "beta", label: "Beta" },
];

const Harness = ({ inModal }: { inModal: boolean }) => {
  const select = (
    <SimpleSelect
      toggleId="pick-one"
      toggleAriaLabel="Pick one"
      options={options}
      onSelect={() => undefined}
    />
  );
  return inModal ? (
    <Modal isOpen>
      <ModalBody>{select}</ModalBody>
    </Modal>
  ) : (
    <div>{select}</div>
  );
};

describe.each([false, true])("SimpleSelect keyboard, inModal=%s", (inModal) => {
  it("moves focus into the listbox on ArrowDown", async () => {
    const user = userEvent.setup();
    render(<Harness inModal={inModal} />);

    const toggle = await screen.findByLabelText("Pick one");
    await user.click(toggle);
    expect(await screen.findByRole("listbox")).toBeInTheDocument();

    await user.keyboard("{ArrowDown}");
    const listbox = screen.getByRole("listbox");
    expect(listbox.contains(document.activeElement)).toBe(true);
  });
});
