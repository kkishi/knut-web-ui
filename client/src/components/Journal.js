import React, { useState, useEffect, useMemo } from "react";

const Journal = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [payerFilter, setPayerFilter] = useState("All");
  const [payeeFilter, setPayeeFilter] = useState("All");
  const itemsPerPage = 100;

  useEffect(() => {
    fetch("/api/v1/journal")
      .then((response) => response.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
        } else {
          setTransactions(data);
        }
        setLoading(false);
      })
      .catch((error) => {
        console.error("Error fetching journal:", error);
        setError(error.toString());
        setLoading(false);
      });
  }, []);

  const allAccounts = useMemo(() => {
    const accounts = new Set();
    transactions.forEach((t) => {
      accounts.add(t.payer);
      accounts.add(t.payee);
    });
    return ["All", ...Array.from(accounts).sort()];
  }, [transactions]);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return (
      <div>
        <h1>Error</h1>
        <pre>{error}</pre>
      </div>
    );
  }

  const filteredTransactions = transactions.filter((t) => {
    const payerMatch = payerFilter === "All" || t.payer === payerFilter;
    const payeeMatch = payeeFilter === "All" || t.payee === payeeFilter;
    return payerMatch && payeeMatch;
  });

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredTransactions.slice(
    indexOfFirstItem,
    indexOfLastItem
  );

  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage);

  return (
    <div>
      <h1>Journal</h1>
      <div>
        <select
          value={payerFilter}
          onChange={(e) => setPayerFilter(e.target.value)}
          style={{ marginRight: "10px" }}
        >
          {allAccounts.map((acc) => (
            <option key={acc} value={acc}>
              {acc}
            </option>
          ))}
        </select>
        <select
          value={payeeFilter}
          onChange={(e) => setPayeeFilter(e.target.value)}
        >
          {allAccounts.map((acc) => (
            <option key={acc} value={acc}>
              {acc}
            </option>
          ))}
        </select>
      </div>
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Description</th>
            <th>Payer</th>
            <th>Payee</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {currentItems.map((t, index) => (
            <tr key={index}>
              <td>{t.date}</td>
              <td>{t.description}</td>
              <td>{t.payer}</td>
              <td>{t.payee}</td>
              <td style={{ textAlign: "right" }}>
                {t.amount.toFixed(2)} {t.commodity}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div>
        <button
          onClick={() => setCurrentPage(currentPage - 1)}
          disabled={currentPage === 1}
        >
          Previous
        </button>
        <span>
          {" "}
          Page {currentPage} of {totalPages}{" "}
        </span>
        <button
          onClick={() => setCurrentPage(currentPage + 1)}
          disabled={currentPage === totalPages}
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default Journal;
