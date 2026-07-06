import React, { useState, useEffect } from 'react';
import { api } from '../utils/api.js';
import { 
  CircleAlert, 
  DollarSign, 
  Coins, 
  PlusCircle, 
  BookOpen, 
  Search, 
  ArrowRight, 
  CheckCircle,
  FileSpreadsheet
} from 'lucide-react';

export default function Dashboard({ setView, setSelectedLoanId }) {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Stats
  const [stats, setStats] = useState({
    totalDisbursed: 0,
    outstandingPrincipal: 0,
    interestPaid: 0,
    activeCount: 0
  });

  useEffect(() => {
    fetchLoans();
  }, []);

  const fetchLoans = async () => {
    try {
      setLoading(true);
      const data = await api.getLoans();
      setLoans(data);

      // Aggregate metrics
      let totalDisbursed = 0;
      let outstandingPrincipal = 0;
      let interestPaid = 0;
      let activeCount = 0;

      data.forEach(loan => {
        totalDisbursed += loan.loanAmount;
        if (loan.status === 'Active') {
          activeCount += 1;
        }
        // Let's compute based on what the API enriched
        outstandingPrincipal += loan.balancePrincipal || 0;
      });

      // Calculate total interest paid by querying the daybook or summing payments
      // For simplicity, we can fetch the daybook to aggregate Interest Income, or sum it from loan details.
      // Let's call getDayBook to get Interest Income Account credit balance! That shows clean integration.
      try {
        const daybookData = await api.getDayBook();
        let totalInterest = 0;
        daybookData.entries.forEach(entry => {
          if (entry.account === 'Interest Income Account') {
            totalInterest += entry.credit;
          }
        });
        interestPaid = totalInterest;
      } catch (err) {
        console.error('Error fetching daybook for stats:', err);
      }

      setStats({
        totalDisbursed,
        outstandingPrincipal,
        interestPaid,
        activeCount
      });
      setError('');
    } catch (err) {
      setError('Failed to fetch loans data. Check if server is running.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredLoans = loans.filter(loan => 
    loan.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    loan.loanNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    loan.pledgedItem.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div>
          <h1>Pawn Broker Dashboard</h1>
          <p className="subtitle">Overview of your pawn ledger and active loan portfolio.</p>
        </div>
        <div className="action-buttons">
          <button className="btn btn-primary" onClick={() => setView('create-loan')}>
            <PlusCircle size={18} />
            <span>Disburse Loan</span>
          </button>
          <button className="btn btn-secondary" onClick={() => setView('daybook')}>
            <FileSpreadsheet size={18} />
            <span>View Day Book</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="error-banner">
          <CircleAlert size={20} />
          <span>{error}</span>
        </div>
      )}

      {/* Metrics Row */}
      <div className="metrics-grid">
        <div className="metric-card glass">
          <div className="metric-icon primary">
            <Coins size={24} />
          </div>
          <div className="metric-info">
            <p className="metric-label">Active Loans</p>
            <h2 className="metric-val">{stats.activeCount} <span className="metric-sub">/ {loans.length} total</span></h2>
          </div>
        </div>

        <div className="metric-card glass">
          <div className="metric-icon success">
            <DollarSign size={24} />
          </div>
          <div className="metric-info">
            <p className="metric-label">Outstanding Principal</p>
            <h2 className="metric-val">₹{stats.outstandingPrincipal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h2>
          </div>
        </div>

        <div className="metric-card glass">
          <div className="metric-icon warning">
            <DollarSign size={24} />
          </div>
          <div className="metric-info">
            <p className="metric-label">Interest Earnings</p>
            <h2 className="metric-val">₹{stats.interestPaid.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h2>
          </div>
        </div>

        <div className="metric-card glass">
          <div className="metric-icon info">
            <DollarSign size={24} />
          </div>
          <div className="metric-info">
            <p className="metric-label">Total Loan Capital Disbursed</p>
            <h2 className="metric-val">₹{stats.totalDisbursed.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h2>
          </div>
        </div>
      </div>

      {/* Main Content Card */}
      <div className="panel glass">
        <div className="panel-header">
          <h3>Active & Historical Loans Ledger</h3>
          <div className="search-bar">
            <Search size={18} className="search-icon" />
            <input 
              type="text" 
              placeholder="Search by customer name, loan #, or item..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="loading-spinner">Loading transactions...</div>
        ) : filteredLoans.length === 0 ? (
          <div className="empty-state">
            <p>No loans found. Create your first loan using the button above.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Loan No.</th>
                  <th>Customer Name</th>
                  <th>Date</th>
                  <th>Capital Amount</th>
                  <th>Monthly Interest</th>
                  <th>Pledged Item</th>
                  <th>Net Weight</th>
                  <th>Outstanding Bal.</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredLoans.map((loan) => (
                  <tr key={loan._id} className="hoverable-row" onClick={() => {
                    setSelectedLoanId(loan._id);
                    setView('loan-details');
                  }}>
                    <td className="bold text-primary">{loan.loanNumber}</td>
                    <td>{loan.customerName}</td>
                    <td>{new Date(loan.loanDate).toLocaleDateString('en-IN')}</td>
                    <td className="bold">₹{loan.loanAmount.toLocaleString('en-IN')}</td>
                    <td>{loan.interestRate}%</td>
                    <td>{loan.pledgedItem}</td>
                    <td>{loan.netWeight} g</td>
                    <td className="bold text-warning">₹{loan.balancePrincipal?.toLocaleString('en-IN')}</td>
                    <td>
                      <span className={`status-badge ${loan.status.toLowerCase()}`}>
                        {loan.status === 'Active' ? (
                          <span className="dot active"></span>
                        ) : (
                          <CheckCircle size={12} className="inline-icon" />
                        )}
                        {loan.status}
                      </span>
                    </td>
                    <td>
                      <button className="btn btn-icon">
                        <ArrowRight size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
