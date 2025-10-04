import React, { useState, useEffect } from 'react';
import './App.css';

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
      <h1>Balance Sheet</h1>
      <table>
        <thead>
          <tr>
            {headers.map(header => (
              <th key={header}>{header}</th>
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
    </div>
  );
}

export default App;
