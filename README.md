# PawnLedger Pro - Mini Pawn Broker Module

PawnLedger Pro is a premium financial dashboard application designed for Pawn Brokers to disburse loans, track daily transactions, calculate dynamic interest amortizations, receive partial payments, and inspect double-entry accounting records through a real-time Day Book.

Built on the **MERN Stack** (MongoDB, Express.js, React, Node.js) with high-fidelity, fully responsive **Glassmorphism CSS styling**.

---
Line Link : https://pawn-broker-dashboard.vercel.app/

## 🛠️ Technology Stack & Architecture

- **Frontend**: React.js (Vite), Lucide Icons, and Vanilla CSS Grid & Flexbox (fully mobile responsive).
- **Backend**: Node.js, Express.js.
- **Database**: MongoDB & Mongoose.
- **Accounting Engine**: Custom Double-Entry general ledger journal builder.
- **Verification Engine**: Dynamic Node verification test suite.

---

## 🧭 System Design & Accounting Ledger Rules

### 1. Database Schema
- **Counter**: Concurrency-safe atomic sequence tracker.
- **Loan**: Customer profile, disburse capital, and pledged item weight records.
- **Payment**: Split receipt history (Interest component vs. Principal component).
- **AccountingEntry**: Double-entry flat Day Book ledger listings.

### 2. Double-Entry Chart of Accounts
- **Loan Receivable Account** (Asset): Tracks capital lent.
- **Cash Account** (Asset): Physical cash box.
- **Bank Account** (Asset): Bank deposits.
- **Interest Income Account** (Revenue): Cumulative interest earnings.

### 3. Double-Entry Journal Rules
- **Loan Disbursement**:
  - **Debit**: `Loan Receivable Account` (+Capital)
  - **Credit**: `Cash Account` or `Bank Account` (-Capital)
- **Repayment Receipt**:
  - **Debit**: `Cash Account` or `Bank Account` (+Received)
  - **Credit**: `Loan Receivable Account` (-Principal Component)
  - **Credit**: `Interest Income Account` (+Interest Component)

### 4. Dynamic Interest Calculation
- Dynamic accrual calculates interest per day based on the outstanding principal:
  $$\text{Interest} = \text{Principal} \times \frac{\text{Rate per Month}}{100} \times \frac{\text{Days Elapsed}}{30}$$
- Repayments prioritize clearing unpaid accrued interest first. Any remaining balance reduces the outstanding principal.
- **Strict Closure Policy**: A loan cannot close if any accrued interest remains unpaid.

---

## 🚀 Running the Application

### Prerequisites
- Node.js (v18 or higher)
- MongoDB running locally (`mongodb://127.0.0.1:27017`)

### 1. Set Up the Backend
1. Navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Create your `.env` file (see `backend/.env.example`):
   ```env
   PORT=5050
   MONGO_URI=mongodb://127.0.0.1:27017/pawn_broker
   NODE_ENV=development
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```

### 2. Set Up the Frontend
1. Open a new terminal window and navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the Vite development server:
   ```bash
   npm run dev
   ```
4. Open the application in your browser at **`http://localhost:5173`** (or `http://localhost:5174`).

---

## 🧪 Running Verification Tests

To verify calculations, weight validation rules, transactions, and ledger balancing:
1. Navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Execute the verification script:
   ```bash
   node verify.js
   ```
*(This script connects to your database, wipes test collections, registers a loan, checks interest schedules, applies payments, audits Day Book credits/debits, and verifies that the double-entry accounting balances exactly).*
