import React, { useRef, useEffect, useMemo } from "react";
import * as d3 from "d3";

const SunburstChart = ({ data }) => {
  const svgRef = useRef();

  const color = useMemo(() => {
    if (!data || !data.children) return null;
    const colorDomain = data.children.map((child) => child.name);
    return d3
      .scaleOrdinal()
      .domain(colorDomain)
      .range(d3.quantize(d3.interpolateRainbow, colorDomain.length));
  }, [data]);

  useEffect(() => {
    if (!data || !svgRef.current || !color) return;

    const width = 920;
    const height = 920;
    const outerRadius = Math.min(width, height) / 2;

    const format = d3.format(",d");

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

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    if (!root || !root.descendants) return;

    svg
      .attr("viewBox", [-width / 2, -height / 2, width, height])
      .style("font", "10px sans-serif");

    svg
      .selectAll("path")
      .data(root.descendants().slice(1))
      .join("path")
      .attr("fill", (d) => {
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

    svg
      .selectAll("text")
      .data(root.descendants().slice(1))
      .join("text")
      .attr("transform", (d) => `translate(${arc.centroid(d)})`)
      .attr("dy", "0.35em")
      .attr("text-anchor", "middle")
      .style("font-size", "18px")
      .style("fill", "white")
      .style("pointer-events", "none")
      .text((d) => d.data.name)
      .filter((d) => d.x1 - d.x0 < 0.12)
      .remove();

    return () => {
      svg.selectAll("*").remove();
    };
  }, [data, color]);

  return (
    <div style={{ width: "100%", height: "90vh" }}>
      <svg ref={svgRef} style={{ width: "100%", height: "100%" }}></svg>
    </div>
  );
};

export default SunburstChart;
