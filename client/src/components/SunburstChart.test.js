import { render, screen } from "@testing-library/react";
import SunburstChart from "./SunburstChart";

const mockData = {
  name: "root",
  children: [
    {
      name: "child1",
      value: 10,
    },
    {
      name: "child2",
      value: 20,
    },
  ],
};

test("renders svg with content", () => {
  const { container } = render(<SunburstChart data={mockData} />);
  const svg = container.querySelector("svg");
  expect(svg).not.toBeEmptyDOMElement();
});
