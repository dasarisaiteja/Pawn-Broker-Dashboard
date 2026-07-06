import React, { useState, useEffect } from 'react';
import { api } from '../utils/api.js';
import { ArrowLeft, Search, Calendar, CircleAlert, CheckCircle, RotateCcw } from 'lucide-react';

export default function DayBook({ setView }) {
  const [entries, setEntries] = useState([]);
  const [totalDebit, setTotalDebit] = useState(0);
  const [totalCredit, setTotalCredit] = useState(0);
  const [isBalanced, setIsBalanced] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Date filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    fetchDayBook();
  }, []);

  const fetchDayBook = async (start = '', end = '') => {
    try {
      setLoading(true);
      const data = await api.getDayBook(start, end);
      setEntries(data.entries);
      setTotalDebit(data.totalDebit);
      setTotalCredit(data.totalCredit);
      setIsBalanced(data.isBalanced);
      setError('');
    } catch (err) {
      setError('Failed to fetch Day Book ledger. Check server connection.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchDayBook(startDate, endDate);
  };

  const handleReset = () => {
    setStartDate('');
    setEndDate('');
    fetchDayBook('', '');
  };

  return (
    <div className="daybook-container">
      <div className="back-nav">
        <button className="btn-link" onClick={() => setView('dashboard')}>
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </button>
      </div>

      <div className="dashboard-header">
        <div>
          <h1>General Ledger Day Book</h1>
          <p className="subtitle">Real-time listing of all double-entry financial transactions.</p>
        </div>
      </div>

      {error && (
        <div className="error-banner">
          <CircleAlert size={20} />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Options */}
      <div className="panel glass filter-panel">
        <form onSubmit={handleFilterSubmit} className="filter-form">
          <div className="filter-group">
            <label htmlFor="startDate">Start Date</label>
            <input 
              type="date" 
              id="startDate" 
              value={startDate} 
              onChange={(e) => setStartDate(e.target.value)} 
            />
          </div>
          <div className="filter-group">
            <label htmlFor="endDate">End Date</label>
            <input 
              type="date" 
              id="endDate" 
              value={endDate} 
              onChange={(e) => setEndDate(e.target.value)} 
            />
          </div>
          <div className="filter-actions">
            <button type="submit" className="btn btn-primary">
              <Calendar size={16} />
              <span>Apply Filter</span>
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleReset}>
              <RotateCcw size={16} />
              <span>Reset</span>
            </button>
          </div>
        </form>
      </div>

      {/* Main Journal Board */}
      <div className="panel glass">
        {loading ? (
          <div className="loading-spinner">Loading ledger records...</div>
        ) : entries.length === 0 ? (
          <div className="empty-state">
            <p>No transactions found for the selected date range.</p>
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table daybook-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Voucher No.</th>
                    <th>Account Name</th>
                    <th className="text-right">Debit (₹)</th>
                    <th className="text-right">Credit (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => (
                    <tr key={entry._id} className={entry.debit > 0 ? 'debit-row' : 'credit-row'}>
                      <td>{new Date(entry.date).toLocaleDateString('en-IN')}</td>
                      <td className="bold text-primary">{entry.voucherNo}</td>
                      <td className={entry.credit > 0 ? 'indented-account' : ''}>
                        {entry.account}
                      </td>
                      <td className="text-right bold text-success">
                        {entry.debit > 0 ? `₹${entry.debit.toLocaleString('en-IN', {minimumFractionDigits: 2})}` : '-'}
                      </td>
                      <td className="text-right bold text-warning">
                        {entry.credit > 0 ? `₹${entry.credit.toLocaleString('en-IN', {minimumFractionDigits: 2})}` : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Reconciliation Totals footer */}
            <div className="daybook-footer">
              <div className="reconciliation-status">
                {isBalanced ? (
                  <div className="status-badge success large">
                    <CheckCircle size={16} className="inline-icon" />
                    <span>Ledger Reconciled & Balanced</span>
                  </div>
                ) : (
                  <div className="status-badge danger large">
                    <CircleAlert size={16} className="inline-icon" />
                    <span>Unbalanced Ledger (Discrepancy Detected)</span>
                  </div>
                )}
              </div>
              <div className="totals-box">
                <div className="total-row">
                  <span>Total Debit:</span>
                  <span className="bold text-success">₹{totalDebit.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                </div>
                <div className="total-row">
                  <span>Total Credit:</span>
                  <span className="bold text-warning">₹{totalCredit.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
