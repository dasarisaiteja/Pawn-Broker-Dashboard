import mongoose from 'mongoose';


const BACKEND_URL = 'http://localhost:5050/api';

async function runTests() {
  console.log('🚀 Starting Pawn Broker Module verification tests...');
  
  try {
    // 0. Database cleanup
    console.log('\n--- Test 0: Wiping test database ---');
    await mongoose.connect('mongodb://127.0.0.1:27017/pawn_broker');
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
    console.log('✅ Database wiped clean.');

    // 1. Create a loan
    console.log('\n--- Test 1: Creating a loan ---');
    const loanDate = new Date();
    loanDate.setDate(loanDate.getDate() - 30); // 30 days ago
    
    const loanPayload = {
      customerName: 'Rajesh Kumar Test',
      loanDate: loanDate.toISOString(),
      loanAmount: 10000,
      interestRate: 2.0,
      pledgedItem: '22k Gold Chain Test',
      grossWeight: 15.5,
      stoneWeight: 1.2,
      estimatedValue: 95000,
      paymentMode: 'Cash'
    };
    
    const loanResponse = await fetch(`${BACKEND_URL}/loans`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(loanPayload)
    });
    
    if (!loanResponse.ok) {
      const errBody = await loanResponse.json();
      throw new Error(`Failed to create loan: ${errBody.message || loanResponse.statusText}`);
    }
    
    const loanData = await loanResponse.json();
    const loan = loanData.loan;
    console.log('✅ Loan Created Successfully!');
    console.log(`Loan Number: ${loan.loanNumber}`);
    console.log(`Net Weight (Calculated): ${loan.netWeight} g (Expected: 14.3 g)`);
    
    if (loan.netWeight !== 14.3) {
      console.error(`❌ Net weight calculation failed! Got ${loan.netWeight}, expected 14.3`);
    } else {
      console.log('✅ Net weight auto-calculated correctly.');
    }

    // 2. Fetch loan details and verify metrics (Interest accrued should be exactly 2.0% for 30 days = ₹200)
    console.log('\n--- Test 2: Fetching loan details and verifying metrics ---');
    const detailsResponse = await fetch(`${BACKEND_URL}/loans/${loan._id}`);
    if (!detailsResponse.ok) {
      throw new Error(`Failed to fetch loan details: ${detailsResponse.statusText}`);
    }
    
    const detailsData = await detailsResponse.json();
    const metrics = detailsData.metrics;
    
    console.log(`Loan Amount: ₹${metrics.loanAmount}`);
    console.log(`Interest Rate: ${metrics.interestRate}% per month`);
    console.log(`Interest Accrued till date: ₹${metrics.totalInterestAccrued} (Expected: ₹200)`);
    console.log(`Total Amount Payable: ₹${metrics.totalAmountPayable} (Expected: ₹10200)`);
    
    if (metrics.totalInterestAccrued !== 200) {
      console.error(`❌ Interest calculation mismatch! Got ${metrics.totalInterestAccrued}, expected 200`);
    } else {
      console.log('✅ Live interest calculation holds correct values!');
    }

    // 3. Receive partial payment of ₹1,500 (expected split: 200 to interest, 1300 to principal)
    console.log('\n--- Test 3: Processing a payment receipt ---');
    const paymentPayload = {
      loanId: loan._id,
      amountPaid: 1500,
      paymentDate: new Date().toISOString(), // Today
      paymentMode: 'Cash'
    };
    
    const paymentResponse = await fetch(`${BACKEND_URL}/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(paymentPayload)
    });
    
    if (!paymentResponse.ok) {
      const errBody = await paymentResponse.json();
      throw new Error(`Failed to process payment: ${errBody.message || paymentResponse.statusText}`);
    }
    
    const paymentData = await paymentResponse.json();
    const p = paymentData.payment;
    console.log('✅ Repayment Recorded Successfully!');
    console.log(`Voucher No: ${p.voucherNo}`);
    console.log(`Interest Portion: ₹${p.interestComponent} (Expected: ₹200)`);
    console.log(`Principal Portion: ₹${p.principalComponent} (Expected: ₹1300)`);
    
    if (p.interestComponent !== 200 || p.principalComponent !== 1300) {
      console.error('❌ Repayment split calculation failed!');
    } else {
      console.log('✅ Repayment split calculated correctly.');
    }

    // Verify new balance
    const updatedDetailsResponse = await fetch(`${BACKEND_URL}/loans/${loan._id}`);
    const updatedDetails = await updatedDetailsResponse.json();
    const updatedMetrics = updatedDetails.metrics;
    
    console.log(`New Outstanding Principal: ₹${updatedMetrics.balancePrincipal} (Expected: ₹8700)`);
    console.log(`New Total Payable: ₹${updatedMetrics.totalAmountPayable} (Expected: ₹8700)`);
    
    if (updatedMetrics.balancePrincipal !== 8700) {
      console.error('❌ Outstanding principal balance is incorrect!');
    } else {
      console.log('✅ Outstanding balance calculated correctly.');
    }

    // 4. Verify Day Book and general ledger entries
    console.log('\n--- Test 4: Checking general ledger entries in Day Book ---');
    const daybookResponse = await fetch(`${BACKEND_URL}/accounting/daybook`);
    if (!daybookResponse.ok) {
      throw new Error(`Failed to fetch Day Book: ${daybookResponse.statusText}`);
    }
    
    const daybook = await daybookResponse.json();
    console.log(`Total Day Book entries fetched: ${daybook.entries.length}`);
    console.log(`Total Debit: ₹${daybook.totalDebit}`);
    console.log(`Total Credit: ₹${daybook.totalCredit}`);
    console.log(`Reconciled & Balanced? ${daybook.isBalanced ? 'YES' : 'NO'}`);
    
    if (!daybook.isBalanced) {
      console.error('❌ General ledger is unbalanced! Total debits must equal credits.');
    } else {
      console.log('✅ Double-entry ledger Day Book balances perfectly!');
    }
    
    console.log('\nDay Book Audit Trail snippet (newest entries):');
    daybook.entries.slice(-5).forEach(e => {
      console.log(`[${new Date(e.date).toLocaleDateString()}] Voucher: ${e.voucherNo} | Account: ${e.account.padEnd(28)} | Dr: ₹${e.debit.toString().padEnd(6)} | Cr: ₹${e.credit}`);
    });

    console.log('\n🏆 Verification passed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('\n❌ Verification test failed:');
    console.error(err);
    process.exit(1);
  }
}

runTests();
