import React, { useRef, useEffect } from "react";
import * as d3 from "d3";

const SunburstChart = ({ data }) => {
  const svgRef = useRef();

  useEffect(() => {
    // Add null check for data and SVG ref
    if (!data || !svgRef.current) return;

    const width = 920;
    const height = 920;
    const outerRadius = Math.min(width, height) / 2;

    const format = d3.format(",d");

    // Use all top-level children for color domain
    const colorDomain = data.children.map((child) => child.name);
    const color = d3
      .scaleOrdinal()
      .domain(colorDomain)
      .range(d3.quantize(d3.interpolateRainbow, colorDomain.length));

    // Define a radial scale
    const y = d3.scaleLinear().range([0, outerRadius]);

    const arc = d3
      .arc()
      .startAngle((d) => d.x0)
      .endAngle((d) => d.x1)
      .padAngle((d) => Math.min((d.x1 - d.x0) / 2, 0.005))
      .padRadius(outerRadius)
      .innerRadius((d) => y(d.y0))
      .outerRadius((d) => y(d.y1) - 1);

    const partition = (data) => {
      const root = d3
        .hierarchy(data)
        .sum((d) => d.value)
        .sort((a, b) => b.value - a.value);

      y.domain([0, 1]);
      return d3.partition().size([2 * Math.PI, 1])(root);
    };

    const root = partition(data);

    // Clear previous SVG contents and store selection
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    // Only proceed if we have valid data
    if (!root || !root.descendants) return;

    svg
      .attr("viewBox", [-width / 2, -height / 2, width, height])
      .attr("width", width)
      .attr("height", height)
      .style("font", "10px sans-serif");

    svg
      .selectAll("path")
      .data(
        root.descendants().slice(1),
        (d) => d.data.name + "-" + d.depth + "-" + d.x0
      ) // Better key function
      .join("path")
      .attr("fill", (d) => {
        // Check for null/undefined before traversing
        if (!d || !d.parent) return color("unknown");
        let ancestor = d;
        while (ancestor.depth > 1 && ancestor.parent)
          ancestor = ancestor.parent;
        return color(ancestor.data.name || "unknown");
      })
      .attr("fill-opacity", (d) => (d.children ? 0.6 : 0.4))
      .attr("d", arc)
      .append("title")
      .text((d) => {
        const names = d
          .ancestors()
          .map((d) => d.data.name || "unknown")
          .reverse()
          .join(" / ");
        return `${names}\nValue: ${format(d.value)}`;
      });

    // Cleanup function
    return () => {
      svg.selectAll("*").remove();
    };
  }, [data]); // dependency array remains the same

  // Add error boundary wrapper
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <svg ref={svgRef}></svg>
    </div>
  );
};

export default SunburstChart;
