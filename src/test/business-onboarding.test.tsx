import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BusinessOnboarding } from "@/components/tbh/BusinessOnboarding";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

afterEach(() => window.localStorage.clear());

describe("Business onboarding", () => {
  it("validates infrastructure and restores the saved profile for editing", () => {
    const { unmount } = render(<BusinessOnboarding />);
    fireEvent.change(screen.getByLabelText("Company name"), { target: { value: "Northwind" } });
    fireEvent.change(screen.getByLabelText(/^Departments/), {
      target: { value: "IT, IT\nOperations" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save business profile" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Select at least one type of infrastructure.",
    );

    fireEvent.click(screen.getByRole("checkbox", { name: "Cloud accounts" }));
    fireEvent.click(screen.getByRole("button", { name: "Save business profile" }));
    expect(screen.getByRole("status")).toHaveTextContent("Business profile saved");
    expect(screen.getByText("IT, Operations")).toBeInTheDocument();
    unmount();

    render(<BusinessOnboarding />);
    expect(screen.getByRole("heading", { name: "Northwind" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Edit profile" }));
    expect(screen.getByLabelText("Company name")).toHaveValue("Northwind");
    expect(screen.getByRole("checkbox", { name: "Cloud accounts" })).toBeChecked();
  });
});
