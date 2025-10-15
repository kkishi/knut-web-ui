import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import Journal from "./Journal";

beforeEach(() => {
  global.fetch = jest.fn();
});

const mockTransactions = [
  {
    date: "2025-10-12",
    description: "Coffee",
    payer: "Assets:Checking",
    payee: "Expenses:Food",
    amount: 3.5,
    commodity: "USD",
  },
  {
    date: "2025-10-13",
    description: "Salary",
    payer: "Income:Salary",
    payee: "Assets:Checking",
    amount: 2000,
    commodity: "USD",
  },
];

test("renders loading state initially", () => {
  global.fetch.mockImplementationOnce(() => new Promise(() => {})); // Never resolves
  render(<Journal />);
  const loadingElement = screen.getByText(/Loading.../i);
  expect(loadingElement).toBeInTheDocument();
});

test("renders journal data after successful fetch", async () => {
  global.fetch.mockResolvedValueOnce({
    json: () => Promise.resolve(mockTransactions),
  });
  render(<Journal />);
  await waitFor(() => screen.getByText(/Coffee/i));
  expect(screen.getByText(/Coffee/i)).toBeInTheDocument();
  expect(
    screen.getByText(
      (content, element) =>
        element.tagName.toLowerCase() === "td" && content.startsWith("Salary")
    )
  ).toBeInTheDocument();
});

test("renders error message on fetch failure", async () => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  global.fetch.mockRejectedValueOnce(new Error("API is down"));
  render(<Journal />);
  await waitFor(() => screen.getByRole("heading", { name: /error/i }));
  expect(screen.getByText(/API is down/)).toBeInTheDocument();
  console.error.mockRestore();
});

test("filters transactions by payer", async () => {
  global.fetch.mockResolvedValueOnce({
    json: () => Promise.resolve(mockTransactions),
  });
  render(<Journal />);
  await waitFor(() => screen.getByText(/Coffee/i));

  const payerFilter = screen.getAllByRole("combobox")[0];
  fireEvent.change(payerFilter, { target: { value: "Assets:Checking" } });

  expect(screen.getByText(/Coffee/i)).toBeInTheDocument();
  expect(
    screen.queryByText(
      (content, element) =>
        element.tagName.toLowerCase() === "td" && content.startsWith("Salary")
    )
  ).not.toBeInTheDocument();
});
