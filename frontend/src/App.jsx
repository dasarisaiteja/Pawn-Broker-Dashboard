import React, { useState } from 'react';
import Dashboard from './components/Dashboard.jsx';
import CreateLoanForm from './components/CreateLoanForm.jsx';
import LoanDetails from './components/LoanDetails.jsx';
import DayBook from './components/DayBook.jsx';
import { Landmark, FileText, LayoutDashboard, PlusCircle } from 'lucide-react';

function App() {
  const [view, setView] = useState('dashboard');
  const [selectedLoanId, setSelectedLoanId] = useState(null);

  const handleNavClick = (targetView) => {
    setView(targetView);
    if (targetView !== 'loan-details') {
      setSelectedLoanId(null);
    }
  };

  return (
    <div className="app-container">
      {/* Premium Navbar */}
      <nav className="navbar">
        <div className="logo-section" onClick={() => handleNavClick('dashboard')} style={{ cursor: 'pointer' }}>
          <div className="logo-icon">
            <Landmark size={28} />
          </div>
          <span className="logo-text">PawnLedger Pro</span>
        </div>
        <div className="nav-links">
          <button 
            className={`nav-item ${view === 'dashboard' ? 'active' : ''}`}
            onClick={() => handleNavClick('dashboard')}
          >
            <LayoutDashboard size={16} className="inline-icon" style={{marginRight: '6px'}} />
            Dashboard
          </button>
          <button 
            className={`nav-item ${view === 'create-loan' ? 'active' : ''}`}
            onClick={() => handleNavClick('create-loan')}
          >
            <PlusCircle size={16} className="inline-icon" style={{marginRight: '6px'}} />
            New Loan
          </button>
          <button 
            className={`nav-item ${view === 'daybook' ? 'active' : ''}`}
            onClick={() => handleNavClick('daybook')}
          >
            <FileText size={16} className="inline-icon" style={{marginRight: '6px'}} />
            Day Book
          </button>
        </div>
      </nav>

      {/* Screen Routing */}
      <main>
        {view === 'dashboard' && (
          <Dashboard setView={setView} setSelectedLoanId={setSelectedLoanId} />
        )}
        {view === 'create-loan' && (
          <CreateLoanForm setView={setView} />
        )}
        {view === 'loan-details' && (
          <LoanDetails selectedLoanId={selectedLoanId} setView={setView} />
        )}
        {view === 'daybook' && (
          <DayBook setView={setView} />
        )}
      </main>
    </div>
  );
}

export default App;
