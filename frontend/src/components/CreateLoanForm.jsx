import React, { useState, useEffect } from 'react';
import { api } from '../utils/api.js';
import { ArrowLeft, Coins, CircleAlert, Sparkles } from 'lucide-react';

export default function CreateLoanForm({ setView }) {
  const [formData, setFormData] = useState({
    customerName: '',
    loanDate: new Date().toISOString().split('T')[0],
    loanAmount: '',
    interestRate: '2.0', // default standard 2%
    pledgedItem: '',
    grossWeight: '',
    stoneWeight: '0',
    estimatedValue: '',
    paymentMode: 'Cash'
  });

  const [netWeight, setNetWeight] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Calculate Net Weight when gross or stone changes
  useEffect(() => {
    const gross = parseFloat(formData.grossWeight) || 0;
    const stone = parseFloat(formData.stoneWeight) || 0;
    setNetWeight(Math.max(0, gross - stone));
  }, [formData.grossWeight, formData.stoneWeight]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Basic Validation
    if (!formData.customerName.trim()) return setError('Customer Name is required');
    if (!formData.loanDate) return setError('Loan Date is required');
    if (!formData.loanAmount || parseFloat(formData.loanAmount) <= 0) return setError('Loan Amount must be greater than zero');
    if (!formData.interestRate || parseFloat(formData.interestRate) < 0) return setError('Interest Rate cannot be negative');
    if (!formData.pledgedItem.trim()) return setError('Pledged Item Name is required');
    if (!formData.grossWeight || parseFloat(formData.grossWeight) <= 0) return setError('Gross Weight must be greater than zero');
    if (parseFloat(formData.stoneWeight) < 0) return setError('Stone Weight cannot be negative');
    if (parseFloat(formData.stoneWeight) >= parseFloat(formData.grossWeight)) return setError('Stone Weight must be less than Gross Weight');
    if (!formData.estimatedValue || parseFloat(formData.estimatedValue) <= 0) return setError('Estimated Value must be greater than zero');

    try {
      setLoading(true);
      await api.createLoan({
        ...formData,
        loanAmount: parseFloat(formData.loanAmount),
        interestRate: parseFloat(formData.interestRate),
        grossWeight: parseFloat(formData.grossWeight),
        stoneWeight: parseFloat(formData.stoneWeight),
        estimatedValue: parseFloat(formData.estimatedValue)
      });

      setSuccess('Loan disbursed successfully and accounting entries logged.');
      setTimeout(() => {
        setView('dashboard');
      }, 1500);
    } catch (err) {
      setError(err.message || 'Failed to create loan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-container">
      <div className="back-nav">
        <button className="btn-link" onClick={() => setView('dashboard')}>
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </button>
      </div>

      <div className="panel glass max-w-xl">
        <div className="form-header">
          <div className="header-icon">
            <Coins size={24} />
          </div>
          <div>
            <h2>Disburse New Loan</h2>
            <p className="subtitle">Enter customer details, pledge articles, and capital disbursement mode.</p>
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

        <form onSubmit={handleSubmit} className="form-grid">
          {/* Customer Name */}
          <div className="form-group col-span-2">
            <label htmlFor="customerName">Customer Name *</label>
            <input
              type="text"
              id="customerName"
              name="customerName"
              placeholder="e.g. Rajesh Kumar"
              value={formData.customerName}
              onChange={handleChange}
              disabled={loading}
              required
            />
          </div>

          {/* Loan Date */}
          <div className="form-group">
            <label htmlFor="loanDate">Disbursement Date *</label>
            <input
              type="date"
              id="loanDate"
              name="loanDate"
              value={formData.loanDate}
              onChange={handleChange}
              disabled={loading}
              required
            />
          </div>

          {/* Payment Mode */}
          <div className="form-group">
            <label htmlFor="paymentMode">Disbursement Mode *</label>
            <select
              id="paymentMode"
              name="paymentMode"
              value={formData.paymentMode}
              onChange={handleChange}
              disabled={loading}
            >
              <option value="Cash">Cash Account</option>
              <option value="Bank">Bank Account</option>
            </select>
          </div>

          {/* Loan Amount */}
          <div className="form-group">
            <label htmlFor="loanAmount">Loan Amount (₹) *</label>
            <input
              type="number"
              id="loanAmount"
              name="loanAmount"
              placeholder="e.g. 25000"
              step="any"
              value={formData.loanAmount}
              onChange={handleChange}
              disabled={loading}
              required
            />
          </div>

          {/* Interest Rate */}
          <div className="form-group">
            <label htmlFor="interestRate">Interest Rate (% per month) *</label>
            <input
              type="number"
              id="interestRate"
              name="interestRate"
              placeholder="e.g. 2.0"
              step="0.01"
              value={formData.interestRate}
              onChange={handleChange}
              disabled={loading}
              required
            />
          </div>

          {/* Divider */}
          <div className="section-divider col-span-2">
            <span>Pledged Item & Article Information</span>
          </div>

          {/* Pledged Item Name */}
          <div className="form-group col-span-2">
            <label htmlFor="pledgedItem">Pledged Item Name *</label>
            <input
              type="text"
              id="pledgedItem"
              name="pledgedItem"
              placeholder="e.g. Gold Chain (22k)"
              value={formData.pledgedItem}
              onChange={handleChange}
              disabled={loading}
              required
            />
          </div>

          {/* Gross Weight */}
          <div className="form-group">
            <label htmlFor="grossWeight">Gross Weight (grams) *</label>
            <input
              type="number"
              id="grossWeight"
              name="grossWeight"
              placeholder="e.g. 15.5"
              step="0.001"
              value={formData.grossWeight}
              onChange={handleChange}
              disabled={loading}
              required
            />
          </div>

          {/* Stone Weight */}
          <div className="form-group">
            <label htmlFor="stoneWeight">Stone Weight (grams)</label>
            <input
              type="number"
              id="stoneWeight"
              name="stoneWeight"
              placeholder="e.g. 1.2"
              step="0.001"
              value={formData.stoneWeight}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          {/* Net Weight (Read Only) */}
          <div className="form-group">
            <label>Calculated Net Weight (g)</label>
            <div className="read-only-field">
              {netWeight.toFixed(3)} g
            </div>
          </div>

          {/* Estimated Value */}
          <div className="form-group">
            <label htmlFor="estimatedValue">Estimated Market Value (₹) *</label>
            <input
              type="number"
              id="estimatedValue"
              name="estimatedValue"
              placeholder="e.g. 95000"
              step="any"
              value={formData.estimatedValue}
              onChange={handleChange}
              disabled={loading}
              required
            />
          </div>

          {/* Submit Button */}
          <div className="form-actions col-span-2">
            <button 
              type="button" 
              className="btn btn-secondary" 
              onClick={() => setView('dashboard')}
              disabled={loading}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? 'Disbursing...' : 'Disburse & Log Voucher'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
