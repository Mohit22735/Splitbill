import { Expense, Settlement } from '../types';

export function calculateSettlements(expenses: Expense[], memberIds: string[]): Settlement[] {
  const balances: Record<string, number> = {};
  memberIds.forEach(id => balances[id] = 0);

  expenses.forEach(expense => {
    // Person who paid gets credit
    balances[expense.paidBy] += expense.amount;

    // Split amount
    const splitCount = expense.splitBetween.length;
    if (splitCount > 0) {
      const share = expense.amount / splitCount;
      expense.splitBetween.forEach(id => {
        if (balances[id] !== undefined) {
          balances[id] -= share;
        }
      });
    }
  });

  const debtors: { id: string; amount: number }[] = [];
  const creditors: { id: string; amount: number }[] = [];

  Object.entries(balances).forEach(([id, balance]) => {
    if (balance < -0.01) {
      debtors.push({ id, amount: Math.abs(balance) });
    } else if (balance > 0.01) {
      creditors.push({ id, amount: balance });
    }
  });

  const settlements: Settlement[] = [];
  let dIndex = 0;
  let cIndex = 0;

  while (dIndex < debtors.length && cIndex < creditors.length) {
    const debtor = debtors[dIndex];
    const creditor = creditors[cIndex];

    const amount = Math.min(debtor.amount, creditor.amount);
    settlements.push({
      from: debtor.id,
      to: creditor.id,
      amount: Number(amount.toFixed(2))
    });

    debtor.amount -= amount;
    creditor.amount -= amount;

    if (debtor.amount < 0.01) dIndex++;
    if (creditor.amount < 0.01) cIndex++;
  }

  return settlements;
}

export function getMemberBalance(expenses: Expense[], userId: string): number {
  let balance = 0;
  expenses.forEach(expense => {
    if (expense.paidBy === userId) {
      balance += expense.amount;
    }
    const splitCount = expense.splitBetween.length;
    if (splitCount > 0 && expense.splitBetween.includes(userId)) {
      balance -= expense.amount / splitCount;
    }
  });
  return balance;
}
