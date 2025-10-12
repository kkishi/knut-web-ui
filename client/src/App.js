import React, { useState, useEffect } from "react";
import "./App.css";
import { Routes, Route, Link, useParams, useLocation } from "react-router-dom";
import SunburstChart from "./components/SunburstChart";
import Journal from "./components/Journal";
import AccountTree from "./components/AccountTree";

const mainAccounts = [
  "Assets",
  "Liabilities",
  "Equity",
  "Income",
  "Expenses",
  "Total (A+L)",
  "Total (E+I+E)",
  "Delta",
];

function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(Math.round(parseFloat(value)));
}

// Component for year-specific expense chart
const YearlyExpenseChart = ({ allData, expenseLevel }) => {
  const { year } = useParams();
  const [selectedAccounts, setSelectedAccounts] = useState(new Set());

  if (!allData || allData.length === 0) {
    return <p>No data available for chart.</p>;
  }

  // Ensure allData[0] exists before trying to access its keys
  if (!allData[0]) {
    return <p>Invalid data structure for chart.</p>;
  }

  const yearHeader = Object.keys(allData[0]).find((h) => h.includes(year));

  if (!yearHeader) {
    return <p>No data for year {year}.</p>;
  }

  const expenseData = allData
    .filter((row) => row.Account.startsWith("Expenses:"))
    .map((row) => ({
      name: row.Account,
      value: Math.abs(parseFloat(row[yearHeader]) || 0),
    }))
    .filter((item) => item.value > 0);

  // Transform flat expenseData into hierarchical data for SunburstChart
  const hierarchicalData = {
    name: "Expenses",
    fullName: "Expenses",
    value: 0,
    children: [],
  }; // Root node is "Expenses"

  expenseData.forEach((item) => {
    const parts = item.name.split(":").map((s) => s.trim());
    let currentParent = hierarchicalData; // Start from the root of the expense tree

    // Skip the first part ("Expenses") as hierarchicalData is already the root
    for (let i = 1; i < parts.length; i++) {
      // Start from index 1
      const part = parts[i];

      console.assert(currentParent.children);
      let childNode = currentParent.children.find(
        (child) => child.name === part
      );

      if (!childNode) {
        childNode = {
          name: part,
          fullName: parts.slice(0, i + 1).join(":"),
          value: 0,
          children: [],
        };
        currentParent.children.push(childNode);
      }
      // If it's the last part, assign the value
      if (i === parts.length - 1) {
        childNode.value = item.value;
      }
      // Move down to the current child node for the next iteration
      currentParent = childNode;
    }
  });

  // Filter hierarchy based on expenseLevel and selectedAccounts
  const numericExpenseLevel = parseInt(expenseLevel, 10);
  const filterHierarchy = (node, currentDepth) => {
    console.assert(node);
    console.assert(
      node === hierarchicalData || selectedAccounts.has(node.fullName)
    );

    var newChildren = [];
    var accValue = node.value;
    for (const child of node.children) {
      if (selectedAccounts.has(child.fullName)) {
        const newChild = filterHierarchy(child, currentDepth + 1);
        newChildren.push(newChild);
        accValue += newChild.accValue;
      }
    }

    // If we are at or beyond the desired level, collapse children
    if (currentDepth >= numericExpenseLevel) {
      return {
        name: node.name,
        value: accValue,
        accValue: node.value,
        children: [],
      };
    }

    return {
      name: node.name,
      value: node.value,
      accValue: accValue,
      children: newChildren,
    };
  };

  const filteredHierarchicalData = filterHierarchy(hierarchicalData, 0); // Start filtering from depth 0 (root)
  return (
    <div className="yearly-chart-container" style={{ display: "flex" }}>
      <div style={{ flex: 1 }}>
        <h2>Expense Distribution ({year})</h2>
        <h3>
          Total Filtered Expense:{" "}
          {formatNumber(filteredHierarchicalData.accValue)}
        </h3>
        <SunburstChart data={filteredHierarchicalData} />
        <Link to="/">Back to Balance Sheet</Link>
      </div>
      <div style={{ width: "250px", padding: "10px" }}>
        <AccountTree
          data={hierarchicalData}
          onSelectionChange={setSelectedAccounts}
        />
      </div>
    </div>
  );
};

function BalanceSheetTable({ data, headers, selectedCommodity }) {
  const displayHeaders =
    selectedCommodity !== "None"
      ? headers.filter((h) => h !== "Comm")
      : headers;

  return (
    <>
      <h1>Balance Sheet</h1>
      <table>
        <thead>
          <tr>
            {displayHeaders.map((header) => (
              <th key={header}>
                {header.match(/\d{4}/) ? (
                  <Link to={`/expenses/${header.match(/\d{4}/)[0]}`}>
                    {header}
                  </Link>
                ) : (
                  header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => {
            const isMainAccount = mainAccounts.includes(row.Account);
            const isSubAccount = !isMainAccount && row.Account.trim() !== "";
            const isTotalRow = row.Account.startsWith("Total");

            let rowClass = "";
            if (isMainAccount) rowClass = "main-account";
            if (isTotalRow) rowClass = "total-row";

            return (
              <tr key={index} className={rowClass}>
                {displayHeaders.map((header) => {
                  if (header === "Account") {
                    return (
                      <td
                        key={header}
                        style={{ paddingLeft: isSubAccount ? "2em" : "0.75em" }}
                      >
                        {row[header]}
                      </td>
                    );
                  }

                  const value = row[header];
                  const number = parseFloat(value);
                  const style = { textAlign: "right" };

                  if (!isNaN(number)) {
                    if (number > 0) {
                      style.color = "green";
                    } else {
                      style.color = "red";
                    }
                  }

                  return (
                    <td key={header} style={style}>
                      {formatNumber(value)}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}

function App() {
  const location = useLocation();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [level, setLevel] = useState("2"); // Default level
  const [period, setPeriod] = useState("--years"); // Default period
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState(new Date().toISOString().split("T")[0]); // Default to current date
  const [commodity, setCommodity] = useState("CHF"); // Default commodity
  const [availableCommodities, setAvailableCommodities] = useState([]);

  useEffect(() => {
    // Fetch available commodities
    fetch("/api/v1/commodities")
      .then((response) => response.json())
      .then((data) => {
        setAvailableCommodities(data);
        if (data.length > 0) {
          // If the current commodity is not 'None' and not in the fetched list, set to first available
          if (commodity !== "None" && !data.includes(commodity)) {
            setCommodity(data[0]);
          }
        } else {
          // If no commodities are available
          setCommodity("None");
        }
      })
      .catch((error) => {
        console.error("Error fetching commodities:", error);
      });

    let url = `/api/v1/balance-sheet?level=${level}&period=${period}`;
    if (commodity !== "None") {
      url += `&commodity=${commodity}`;
    }
    if (fromDate) {
      url += `&from=${fromDate}`;
    }
    if (toDate) {
      url += `&to=${toDate}`;
    }

    fetch(url)
      .then((response) => response.json())
      .then((data) => {
        setData(data);
        setLoading(false);
      })
      .catch((error) => {
        console.error("Error fetching data:", error);
        setLoading(false);
      });
  }, [level, period, fromDate, toDate, commodity]); // Re-run effect when level, period, fromDate, toDate, or commodity changes

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!data.length) {
    return <div>No data to display</div>;
  }

  const originalHeaders = Object.keys(data[0]);
  const otherHeaders = originalHeaders
    .filter((h) => h !== "Account" && h !== "Comm")
    .sort();
  const headers = ["Account", "Comm", ...otherHeaders];

  return (
    <div className="App">
      <nav>
        <Link to="/" style={{ marginRight: "10px" }}>
          Balance Sheet
        </Link>
        <Link to="/journal">Journal</Link>
      </nav>
      {(location.pathname === "/" ||
        location.pathname.startsWith("/expenses/")) && (
        <div style={{ marginBottom: "20px" }}>
          <label htmlFor="level-select">Detail Level: </label>
          <select
            id="level-select"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
          >
            {[1, 2, 3, 4, 5].map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <label htmlFor="period-select" style={{ marginLeft: "20px" }}>
            Period:{" "}
          </label>
          <select
            id="period-select"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option value="--days">Days</option>
            <option value="--weeks">Weeks</option>
            <option value="--months">Months</option>
            <option value="--quarters">Quarters</option>
            <option value="--years">Years</option>
          </select>

          <label htmlFor="from-date" style={{ marginLeft: "20px" }}>
            From:{" "}
          </label>
          <input
            type="date"
            id="from-date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />

          <label htmlFor="to-date" style={{ marginLeft: "20px" }}>
            To:{" "}
          </label>
          <input
            type="date"
            id="to-date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />

          <label htmlFor="commodity-select" style={{ marginLeft: "20px" }}>
            Commodity:{" "}
          </label>
          <select
            id="commodity-select"
            value={commodity}
            onChange={(e) => setCommodity(e.target.value)}
          >
            <option value="None">None</option>
            {availableCommodities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      )}
      <Routes>
        <Route
          path="/"
          element={
            <BalanceSheetTable
              data={data}
              headers={headers}
              selectedCommodity={commodity}
            />
          }
        />
        <Route
          path="/expenses/:year"
          element={<YearlyExpenseChart allData={data} expenseLevel={level} />}
        />
        <Route path="/journal" element={<Journal />} />
      </Routes>
    </div>
  );
}

export default App;
