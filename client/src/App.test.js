import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import App from "./App";

test("renders app title", async () => {
  const mockBalanceSheet = [{ Account: "Assets", Comm: "USD", 2025: "1000" }];
  const mockCommodities = ["USD", "CHF"];

  jest.spyOn(global, "fetch").mockImplementation((url) =>
    Promise.resolve({
      json: () => {
        if (url.includes("/api/v1/commodities")) {
          return Promise.resolve(mockCommodities);
        }
        return Promise.resolve(mockBalanceSheet);
      },
    })
  );

  render(
    <MemoryRouter>
      <App />
    </MemoryRouter>
  );
  const titleElement = await screen.findByRole("heading", {
    name: /Balance Sheet/i,
  });
  expect(titleElement).toBeInTheDocument();
});
