import { render, screen, fireEvent } from "@testing-library/react";
import AccountTree from "./AccountTree";

const mockData = {
  name: "Root",
  fullName: "Root",
  children: [
    {
      name: "Child1",
      fullName: "Root:Child1",
      children: [],
    },
    {
      name: "Child2",
      fullName: "Root:Child2",
      children: [],
    },
  ],
};

test("renders AccountTree component", () => {
  const handleChange = jest.fn();
  render(<AccountTree data={mockData} onSelectionChange={handleChange} />);
  const rootElement = screen.getByText(/Root/i);
  expect(rootElement).toBeInTheDocument();
});

test("handles checkbox clicks", () => {
  const handleChange = jest.fn();
  render(<AccountTree data={mockData} onSelectionChange={handleChange} />);
  const rootCheckbox = screen.getAllByRole("checkbox")[0];
  fireEvent.click(rootCheckbox);
  expect(handleChange).toHaveBeenCalled();
});
