import { render, screen } from "@testing-library/react";
import ExpensePieChart from "./ExpensePieChart";

jest.mock("recharts", () => {
  const OriginalModule = jest.requireActual("recharts");
  return {
    ...OriginalModule,
    ResponsiveContainer: ({ children }) => (
      <OriginalModule.ResponsiveContainer width={800} height={800}>
        {children}
      </OriginalModule.ResponsiveContainer>
    ),
  };
});

const mockData = [
  { name: "Category A", value: 400 },
  { name: "Category B", value: 300 },
];

test("renders no data message when data is not provided", () => {
  render(<ExpensePieChart data={[]} />);
  const noDataElement = screen.getByText(/No expense data to display./i);
  expect(noDataElement).toBeInTheDocument();
});

test("renders pie chart with data", async () => {
  const consoleWarnSpy = jest
    .spyOn(console, "warn")
    .mockImplementation(() => {});
  render(<ExpensePieChart data={mockData} />);
  const categoryAElement = await screen.findByText(/Category A/i);
  const categoryBElement = await screen.findByText(/Category B/i);
  expect(categoryAElement).toBeInTheDocument();
  expect(categoryBElement).toBeInTheDocument();
  consoleWarnSpy.mockRestore();
});
