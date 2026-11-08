import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import AssignmentAmountModal from "./AssignmentAmountModal.jsx";

test("allows replacing the default amount after temporarily clearing the input", () => {
  const onConfirm = jest.fn();

  render(
    <AssignmentAmountModal
      visible
      itemName="Gold"
      defaultQuantity={1}
      onConfirm={onConfirm}
      onCancel={() => {}}
    />,
  );

  const amountInput = screen.getByRole("spinbutton");
  const confirmButton = screen.getByRole("button", { name: "Confirm" });

  expect(amountInput.value).toBe("1");

  fireEvent.change(amountInput, { target: { value: "" } });
  expect(amountInput.value).toBe("");
  expect(confirmButton).toBeDisabled();

  fireEvent.change(amountInput, { target: { value: "1200" } });
  expect(confirmButton).toBeEnabled();
  fireEvent.click(confirmButton);

  expect(onConfirm).toHaveBeenCalledWith(1200);
});