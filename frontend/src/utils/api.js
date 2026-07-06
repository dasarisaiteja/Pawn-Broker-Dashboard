const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5050/api";
  
const handleResponse = async (response) => {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
  }
  return response.json();
};

export const api = {
  // Loans
  async getLoans() {
    const res = await fetch(`${API_BASE_URL}/loans`);
    return handleResponse(res);
  },

  async getLoanDetails(id) {
    const res = await fetch(`${API_BASE_URL}/loans/${id}`);
    return handleResponse(res);
  },

  async createLoan(loanData) {
    const res = await fetch(`${API_BASE_URL}/loans`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(loanData),
    });
    return handleResponse(res);
  },

  // Payments
  async receivePayment(paymentData) {
    const res = await fetch(`${API_BASE_URL}/payments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(paymentData),
    });
    return handleResponse(res);
  },

  // Accounting Day Book
  async getDayBook(startDate = '', endDate = '') {
    let url = `${API_BASE_URL}/accounting/daybook`;
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    
    const queryString = params.toString();
    if (queryString) {
      url += `?${queryString}`;
    }

    const res = await fetch(url);
    return handleResponse(res);
  },
};
