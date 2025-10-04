import React, { useState, useEffect } from 'react';
import './App.css';
import { Routes, Route, Link, useParams } from 'react-router-dom';
import ExpensePieChart from './components/ExpensePieChart';

const mainAccounts = [
  'Assets', 'Liabilities', 'Equity', 'Income', 'Expenses',
  'Total (A+L)', 'Total (E+I+E)', 'Delta'
];

function formatNumber(value) {
  if (value === null || value === undefined || value === '') {
    return '';
  }
  const number = parseFloat(value);
  if (isNaN(number)) {
    return value;
  }
  return new Intl.NumberFormat('en-US').format(Math.round(number));
}

// Component for year-specific expense chart
const YearlyExpenseChart = ({ allData }) => {
  const { year } = useParams();

  if (!allData || allData.length === 0) {
    return <p>No data available for chart.</p>;
  }

  const yearHeader = allData[0] ? Object.keys(allData[0]).find(h => h.includes(year)) : null;

  if (!yearHeader) {
    return <p>No data for year {year}.</p>;
  }

  const expenseData = [];
  let inExpensesSection = false;

  for (const row of allData) {
    if (row.Account === 'Expenses') {
      inExpensesSection = true;
      continue;
    }
    if (row.Account.startsWith('Total') || row.Account === 'Delta') {
      inExpensesSection = false;
    }

    if (inExpensesSection && row.Account.trim() !== '') {
      const value = parseFloat(row[yearHeader]);
      if (!isNaN(value) && value < 0) { // Expenses are typically negative
        expenseData.push({
          name: row.Account,
          value: Math.abs(value),
        });
      }
    }
  }

  return (
    <div className="yearly-chart-container">
      <h2>Expense Distribution ({year})</h2>
      <ExpensePieChart data={expenseData} />
      <Link to="/">Back to Balance Sheet</Link>
    </div>
  );
};

function BalanceSheetTable({ data, headers }) {
  return (
    <>
      <h1>Balance Sheet</h1>
      <table>
        <thead>
          <tr>
            {headers.map(header => (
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
            const isSubAccount = !isMainAccount && row.Account.trim() !== '';
            const isTotalRow = row.Account.startsWith('Total');

            let rowClass = '';
            if (isMainAccount) rowClass = 'main-account';
            if (isTotalRow) rowClass = 'total-row';

            return (
              <tr key={index} className={rowClass}>
                {headers.map(header => {
                  if (header === 'Account') {
                    return (
                      <td key={header} style={{ paddingLeft: isSubAccount ? '2em' : '0.75em' }}>
                        {row[header]}
                      </td>
                    );
                  }

                  const value = row[header];
                  const number = parseFloat(value);
                  const style = { textAlign: 'right' };

                  if (!isNaN(number)) {
                    if (number > 0) {
                      style.color = 'green';
                    } else {
                      style.color = 'red';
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
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/v1/balance-sheet')
      .then(response => response.json())
      .then(data => {
        setData(data);
        setLoading(false);
      })
      .catch(error => {
        console.error('Error fetching data:', error);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!data.length) {
    return <div>No data to display</div>;
  }

  const originalHeaders = Object.keys(data[0]);
  const headers = ['Account', ...originalHeaders.filter(h => h !== 'Account').sort()];

  return (
    <div className="App">
      <Routes>
        <Route path="/" element={<BalanceSheetTable data={data} headers={headers} />} />
        <Route path="/expenses/:year" element={<YearlyExpenseChart allData={data} />} />
      </Routes>
    </div>
  );
}

export default App;
