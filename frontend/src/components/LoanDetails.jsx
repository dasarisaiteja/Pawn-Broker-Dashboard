import React, { useState, useEffect } from 'react';
import { api } from '../utils/api.js';
import { 
  ArrowLeft, 
  Coins, 
  CircleAlert, 
  Sparkles, 
  History, 
  PlusCircle,
  Receipt,
  Scale,
  Calendar,
  Layers
} from 'lucide-react';

export default function LoanDetails({ selectedLoanId, setView }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Repayment Form State
  const [amountPaid, setAmountPaid] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [submitting, setSubmitting] = useState(false);

  // Live Repayment Preview Splits
  const [previewSplit, setPreviewSplit] = useState({
    interest: 0,
    principal: 0,
    newBalance: 0,
    unpaidInterestAtDate: 0
  });

  useEffect(() => {
    fetchDetails();
  }, [selectedLoanId]);

  const fetchDetails = async () => {
    try {
      setLoading(true);
      const details = await api.getLoanDetails(selectedLoanId);
      setData(details);
      setError('');
    } catch (err) {
      setError('Failed to load loan details.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Run Split Preview Calculation on Client whenever inputs change
  useEffect(() => {
    if (!data || !amountPaid) {
      setPreviewSplit({ interest: 0, principal: 0, newBalance: 0, unpaidInterestAtDate: 0 });
      return;
    }

    const { loan, payments } = data;
    const rate = loan.interestRate;
    const loanAmount = loan.loanAmount;
    const inputVal = parseFloat(amountPaid) || 0;
    const selectedDate = new Date(paymentDate);

    // Timeline calculation
    let outstanding = loanAmount;
    let unpaid = 0;
    let lastDate = new Date(loan.loanDate);

    // 1. Trace prior payments chronologically
    const sortedPayments = [...payments].sort((a, b) => new Date(a.paymentDate) - new Date(b.paymentDate));
    for (const p of sortedPayments) {
      const pDate = new Date(p.paymentDate);
      const diffDays = Math.max(0, pDate - lastDate) / (1000 * 60 * 60 * 24);
      unpaid += outstanding * (rate / 100) * (diffDays / 30);
      unpaid = Math.max(0, unpaid - p.interestComponent);
      outstanding = Math.max(0, outstanding - p.principalComponent);
      lastDate = pDate;
    }

    // 2. Add interval from last transaction to selected payment date
    const finalDays = Math.max(0, selectedDate - lastDate) / (1000 * 60 * 60 * 24);
    unpaid += outstanding * (rate / 100) * (finalDays / 30);

    // 3. Apply inputVal split
    const interestSplit = Math.min(inputVal, unpaid);
    let principalSplit = Math.max(0, inputVal - interestSplit);

    if (principalSplit > outstanding) {
      principalSplit = outstanding;
    }

    const newOutstanding = Math.max(0, outstanding - principalSplit);

    setPreviewSplit({
      interest: Math.round(interestSplit * 100) / 100,
      principal: Math.round(principalSplit * 100) / 100,
      newBalance: Math.round(newOutstanding * 100) / 100,
      unpaidInterestAtDate: Math.round(unpaid * 100) / 100
    });

  }, [amountPaid, paymentDate, data]);

  const handleRepaySubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!amountPaid || parseFloat(amountPaid) <= 0) {
      return setError('Payment amount must be greater than zero');
    }

    const maxAllowed = previewSplit.unpaidInterestAtDate + data.metrics.balancePrincipal;
    if (parseFloat(amountPaid) > maxAllowed + 0.01) {
      return setError(`Payment exceeds the maximum payable amount of ₹${maxAllowed.toFixed(2)} at this date.`);
    }

    try {
      setSubmitting(true);
      const response = await api.receivePayment({
        loanId: selectedLoanId,
        amountPaid: parseFloat(amountPaid),
        paymentDate,
        paymentMode
      });
      setSuccess(response.message);
      setAmountPaid('');
      fetchDetails(); // Reload data
    } catch (err) {
      setError(err.message || 'Payment processing failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading-spinner">Loading loan details...</div>;
  if (!data) return <div className="error-banner">Loan details not found.</div>;

  const { loan, metrics, payments, ledger } = data;

  return (
    <div className="loan-details-container">
      <div className="back-nav">
        <button className="btn-link" onClick={() => setView('dashboard')}>
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </button>
      </div>

      {/* Title Header */}
      <div className="loan-detail-header">
        <div>
          <span className="loan-no">{loan.loanNumber}</span>
          <h2>{loan.customerName}</h2>
          <p className="item-pledged">Pledged: <span className="bold">{loan.pledgedItem}</span></p>
        </div>
        <div>
          <span className={`status-badge large ${loan.status.toLowerCase()}`}>
            <span className={`dot ${loan.status.toLowerCase()}`}></span>
            {loan.status}
          </span>
        </div>
      </div>

      {error && (
        <div className="error-banner">
          <CircleAlert size={20} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="success-banner">
          <Sparkles size={20} />
          <span>{success}</span>
        </div>
      )}

      {/* Main Grid: Details Left, Repayment Form Right */}
      <div className="details-grid">
        
        {/* Left Side: Loan Details Card & Weights */}
        <div className="details-main-column">
          
          {/* Live Balance Summary Panel */}
          <div className="financials-card glass">
            <h3 className="section-title">Live Financial Status</h3>
            <div className="financials-grid">
              <div className="fin-box">
                <span className="fin-label">Capital Borrowed</span>
                <span className="fin-val">₹{metrics.loanAmount.toLocaleString('en-IN')}</span>
              </div>
              <div className="fin-box">
                <span className="fin-label">Interest Rate</span>
                <span className="fin-val highlight">{metrics.interestRate}% <span className="unit">/ mo</span></span>
              </div>
              <div className="fin-box">
                <span className="fin-label">Interest Accrued</span>
                <span className="fin-val text-warning">₹{metrics.totalInterestAccrued.toLocaleString('en-IN')}</span>
              </div>
              <div className="fin-box">
                <span className="fin-label">Interest Paid</span>
                <span className="fin-val text-success">₹{metrics.interestPaid.toLocaleString('en-IN')}</span>
              </div>
              <div className="fin-box">
                <span className="fin-label">Principal Paid</span>
                <span className="fin-val text-success">₹{metrics.principalPaid.toLocaleString('en-IN')}</span>
              </div>
              <div className="fin-box highlight-box">
                <span className="fin-label text-primary">Balance Principal</span>
                <span className="fin-val text-primary">₹{metrics.balancePrincipal.toLocaleString('en-IN')}</span>
              </div>
            </div>
            <div className="net-payable-row">
              <span>Total Amount Payable (Principal + Unpaid Interest)</span>
              <span className="pay-total">₹{metrics.totalAmountPayable.toLocaleString('en-IN')}</span>
            </div>
          </div>

          {/* Article / Collateral Weights */}
          <div className="panel glass article-info">
            <h3><Scale size={18} className="title-icon" /> Collateral & Pledge Article Details</h3>
            <div className="weights-grid">
              <div className="weight-box">
                <span className="w-label">Gross Weight</span>
                <span className="w-val">{loan.grossWeight.toFixed(3)} <span className="unit">g</span></span>
              </div>
              <div className="weight-box">
                <span className="w-label">Stone Weight</span>
                <span className="w-val">{loan.stoneWeight.toFixed(3)} <span className="unit">g</span></span>
              </div>
              <div className="weight-box highlight">
                <span className="w-label">Net Gold Weight</span>
                <span className="w-val">{loan.netWeight.toFixed(3)} <span className="unit">g</span></span>
              </div>
              <div className="weight-box">
                <span className="w-label">Estimated Value</span>
                <span className="w-val">₹{loan.estimatedValue.toLocaleString('en-IN')}</span>
              </div>
            </div>
            <div className="article-meta">
              <div>
                <span>Pledge Date: </span>
                <span className="bold">{new Date(loan.loanDate).toLocaleDateString('en-IN')}</span>
              </div>
              <div>
                <span>Disbursed via: </span>
                <span className="bold">{loan.paymentMode} Account</span>
              </div>
            </div>
          </div>

        </div>

        {/* Right Side: Repay Form Panel */}
        <div className="details-side-column">
          {loan.status === 'Active' ? (
            <div className="panel glass repay-panel">
              <h3><Receipt size={18} className="title-icon" /> Receive Payment</h3>
              <p className="panel-desc">Record full or partial repayment. The system distributes payments to accrued interest first.</p>
              
              <form onSubmit={handleRepaySubmit} className="repay-form">
                <div className="form-group">
                  <label htmlFor="amountPaid">Amount Received (₹) *</label>
                  <input
                    type="number"
                    id="amountPaid"
                    placeholder="e.g. 5000"
                    step="any"
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    disabled={submitting}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="paymentDate">Payment Date *</label>
                  <input
                    type="date"
                    id="paymentDate"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    disabled={submitting}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="paymentMode">Payment Mode *</label>
                  <select
                    id="paymentMode"
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value)}
                    disabled={submitting}
                  >
                    <option value="Cash">Cash Account</option>
                    <option value="Bank">Bank Account</option>
                  </select>
                </div>

                {/* Real-time split preview */}
                {amountPaid && parseFloat(amountPaid) > 0 && (
                  <div className="split-preview">
                    <h4>Repayment Breakdown (Preview)</h4>
                    <div className="preview-row">
                      <span>Unpaid Interest (At Payment Date):</span>
                      <span className="bold text-warning">₹{previewSplit.unpaidInterestAtDate.toLocaleString('en-IN', {minimumFractionDigits:2})}</span>
                    </div>
                    <div className="preview-divider"></div>
                    <div className="preview-row">
                      <span>Applied to Interest:</span>
                      <span className="bold text-success">₹{previewSplit.interest.toLocaleString('en-IN', {minimumFractionDigits:2})}</span>
                    </div>
                    <div className="preview-row">
                      <span>Applied to Principal:</span>
                      <span className="bold text-success">₹{previewSplit.principal.toLocaleString('en-IN', {minimumFractionDigits:2})}</span>
                    </div>
                    <div className="preview-row highlight">
                      <span>New Outstanding Principal:</span>
                      <span className="bold text-primary">₹{previewSplit.newBalance.toLocaleString('en-IN', {minimumFractionDigits:2})}</span>
                    </div>
                  </div>
                )}

                <button 
                  type="submit" 
                  className="btn btn-primary btn-block"
                  disabled={submitting || (amountPaid && parseFloat(amountPaid) > (previewSplit.unpaidInterestAtDate + metrics.balancePrincipal) + 0.01)}
                >
                  {submitting ? 'Recording...' : 'Process Payment'}
                </button>
              </form>
            </div>
          ) : (
            <div className="panel glass closed-loan-banner">
              <Sparkles size={32} className="success-icon" />
              <h3>Fully Paid & Settled</h3>
              <p>This loan has been closed. All principal and accrued interest have been successfully collected.</p>
            </div>
          )}
        </div>

      </div>

      {/* Bottom Grid: Transaction Logs & Journal Ledgers */}
      <div className="history-section">
        {/* Payment History */}
        <div className="panel glass">
          <h3><History size={18} className="title-icon" /> Repayment History</h3>
          {payments.length === 0 ? (
            <div className="empty-state mini">
              <p>No repayments have been recorded yet for this loan.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table mini">
                <thead>
                  <tr>
                    <th>Voucher No.</th>
                    <th>Payment Date</th>
                    <th>Mode</th>
                    <th>Total Received</th>
                    <th>Interest Portion</th>
                    <th>Principal Portion</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p._id}>
                      <td className="bold text-primary">{p.voucherNo}</td>
                      <td>{new Date(p.paymentDate).toLocaleDateString('en-IN')}</td>
                      <td>{p.paymentMode}</td>
                      <td className="bold">₹{p.amountPaid.toLocaleString('en-IN')}</td>
                      <td className="text-warning">₹{p.interestComponent.toLocaleString('en-IN')}</td>
                      <td className="text-success">₹{p.principalComponent.toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Double-Entry Ledger for this Loan */}
        <div className="panel glass">
          <h3><Layers size={18} className="title-icon" /> Accounting Double-Entry Audits</h3>
          {ledger.length === 0 ? (
            <div className="empty-state mini">
              <p>No double entries generated yet.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table mini ledger-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Voucher No.</th>
                    <th>Account Title</th>
                    <th className="text-right">Debit (₹)</th>
                    <th className="text-right">Credit (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.map((entry) => (
                    <tr key={entry._id} className={entry.debit > 0 ? 'debit-row' : 'credit-row'}>
                      <td>{new Date(entry.date).toLocaleDateString('en-IN')}</td>
                      <td className="bold">{entry.voucherNo}</td>
                      <td className={entry.credit > 0 ? 'indented-account' : ''}>{entry.account}</td>
                      <td className="text-right bold text-success">{entry.debit > 0 ? `₹${entry.debit.toLocaleString('en-IN', {minimumFractionDigits: 2})}` : '-'}</td>
                      <td className="text-right bold text-warning">{entry.credit > 0 ? `₹${entry.credit.toLocaleString('en-IN', {minimumFractionDigits: 2})}` : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
