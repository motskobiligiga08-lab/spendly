
/* =========================================
   SPENDLY — FINANCE APPLICATION
   ========================================= */

"use strict";

const STORAGE_KEY = "spendly-transactions-v1";

const form = document.getElementById("transactionForm");
const typeInput = document.getElementById("transactionType");
const amountInput = document.getElementById("transactionAmount");
const categoryInput = document.getElementById("transactionCategory");
const dateInput = document.getElementById("transactionDate");
const noteInput = document.getElementById("transactionNote");

const balanceElement = document.getElementById("totalBalance");
const incomeElement = document.getElementById("totalIncome");
const expensesElement = document.getElementById("totalExpenses");
const monthElement = document.getElementById("currentMonth");

const listElement = document.getElementById("transactionList");
const countElement = document.getElementById("transactionCount");
const feedbackElement = document.getElementById("formFeedback");

/* CATEGORY ICONS */

const categoryIcons = {
  Food: "◉",
  Transport: "↗",
  Housing: "⌂",
  Shopping: "◇",
  Health: "+",
  Entertainment: "♫",
  Salary: "↑",
  Business: "▦",
  Other: "○"
};

/* DATE HELPERS */

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);

  const date = new Date(year, month - 1, day);

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);
}

function getCurrentMonth() {
  return new Intl.DateTimeFormat("en", {
    month: "long",
    year: "numeric"
  }).format(new Date());
}

/* MONEY HELPERS */

/*
  Store money as integer tetri.
  100 tetri = 1 GEL.
  This avoids floating-point arithmetic errors.
*/

function parseAmount(value) {
  const normalized = String(value).trim();

  if (!/^\d{1,10}(\.\d{1,2})?$/.test(normalized)) {
    return null;
  }

  const [whole, fraction = ""] = normalized.split(".");

  const amount =
    Number(whole) * 100 +
    Number((fraction + "00").slice(0, 2));

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return null;
  }

  return amount;
}

function formatMoney(tetri) {
  const amount = (tetri / 100).toFixed(2);

  return new Intl.NumberFormat("en", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number(amount)) + " ₾";
}

/* STORAGE */

function loadTransactions() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) return [];

    const data = JSON.parse(saved);

    if (!Array.isArray(data)) return [];

    return data.filter(item =>
      item &&
      typeof item.id === "string" &&
      (item.type === "income" || item.type === "expense") &&
      Number.isSafeInteger(item.amount) &&
      item.amount > 0 &&
      typeof item.category === "string" &&
      Object.hasOwn(categoryIcons, item.category) &&
      typeof item.date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
      typeof item.note === "string"
    );
  } catch (error) {
    console.error("Unable to load transactions:", error);
    return [];
  }
}

let transactions = loadTransactions();

function saveTransactions() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(transactions)
    );

    return true;
  } catch (error) {
    console.error("Unable to save transactions:", error);

    showFeedback(
      "Unable to save. Please check your browser storage."
    );

    return false;
  }
}

/* FEEDBACK */

function showFeedback(message, isError = false) {
  feedbackElement.textContent = message;

  feedbackElement.style.color = isError
    ? "#c56b67"
    : "#318268";
}

/* MONTH FILTER */

function isCurrentMonth(transaction) {
  const now = new Date();
  const [year, month] = transaction.date.split("-").map(Number);

  return (
    year === now.getFullYear() &&
    month === now.getMonth() + 1
  );
}

/* CALCULATIONS */

function calculateTotals(items) {
  return items.reduce(
    (totals, transaction) => {
      if (transaction.type === "income") {
        totals.income += transaction.amount;
      } else {
        totals.expenses += transaction.amount;
      }

      return totals;
    },
    { income: 0, expenses: 0 }
  );
}

/* DASHBOARD */

function renderDashboard() {
  const currentMonthTransactions =
    transactions.filter(isCurrentMonth);

  const totals = calculateTotals(currentMonthTransactions);

  const balance = totals.income - totals.expenses;

  balanceElement.textContent = formatMoney(balance);
  incomeElement.textContent = formatMoney(totals.income);
  expensesElement.textContent = formatMoney(totals.expenses);

  monthElement.textContent = getCurrentMonth();
}

/* TRANSACTION LIST */

function renderTransactions() {
  listElement.replaceChildren();

  countElement.textContent =
    `${transactions.length} ${
      transactions.length === 1
        ? "transaction"
        : "transactions"
    }`;

  if (transactions.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";

    const icon = document.createElement("span");
    icon.className = "empty-icon";
    icon.textContent = "◎";

    const title = document.createElement("p");
    title.textContent = "No transactions yet.";

    const subtitle = document.createElement("span");
    subtitle.textContent = "Your activity will appear here.";

    empty.append(icon, title, subtitle);
    listElement.appendChild(empty);

    return;
  }

  const sortedTransactions = [...transactions].sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      b.id.localeCompare(a.id)
  );

  sortedTransactions.forEach(transaction => {
    const item = document.createElement("article");
    item.className = "transaction-item";

    const info = document.createElement("div");
    info.className = "transaction-info";

    const icon = document.createElement("div");
    icon.className = "category-icon";
    icon.textContent = categoryIcons[transaction.category];

    const details = document.createElement("div");
    details.className = "transaction-details";

    const title = document.createElement("h3");
    title.textContent =
      transaction.note.trim() || transaction.category;

    const description = document.createElement("p");
    description.textContent =
      `${transaction.category} · ${formatDate(transaction.date)}`;

    details.append(title, description);
    info.append(icon, details);

    const right = document.createElement("div");
    right.className = "transaction-right";

    const amount = document.createElement("span");

    amount.className =
      `transaction-amount ${transaction.type}`;

    amount.textContent =
      `${transaction.type === "income" ? "+" : "−"}${formatMoney(transaction.amount)}`;

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute(
      "aria-label",
      `Delete ${transaction.category} transaction`
    );

    deleteButton.addEventListener("click", () => {
      deleteTransaction(transaction.id);
    });

    right.append(amount, deleteButton);
    item.append(info, right);

    listElement.appendChild(item);
  });
}

/* ADD TRANSACTION */

function addTransaction(event) {
  event.preventDefault();

  const amount = parseAmount(amountInput.value);
  const type = typeInput.value;
  const category = categoryInput.value;
  const date = dateInput.value;
  const note = noteInput.value.trim();

  if (amount === null) {
    showFeedback(
      "Enter a valid amount with up to 2 decimal places.",
      true
    );

    amountInput.focus();
    return;
  }

  if (type !== "income" && type !== "expense") {
    showFeedback("Select a valid transaction type.", true);
    return;
  }

  if (!Object.hasOwn(categoryIcons, category)) {
    showFeedback("Select a valid category.", true);
    return;
  }

  if (
    !date ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    getLocalDateString(new Date(`${date}T12:00:00`)) !== date
  ) {
    showFeedback("Select a valid transaction date.", true);
    dateInput.focus();
    return;
  }

  const transaction = {
    id: crypto.randomUUID(),
    type,
    amount,
    category,
    date,
    note
  };

  transactions.unshift(transaction);

  if (!saveTransactions()) {
    transactions.shift();
    return;
  }

  form.reset();
  dateInput.value = getLocalDateString();

  showFeedback("Transaction added successfully.");

  renderDashboard();
  renderTransactions();
}

/* DELETE TRANSACTION */

function deleteTransaction(id) {
  const previousTransactions = transactions;

  transactions = transactions.filter(
    transaction => transaction.id !== id
  );

  if (!saveTransactions()) {
    transactions = previousTransactions;
    return;
  }

  showFeedback("Transaction deleted.");

  renderDashboard();
  renderTransactions();
}

/* INITIALIZATION */

function initializeApp() {
  dateInput.value = getLocalDateString();

  monthElement.textContent = getCurrentMonth();

  form.addEventListener("submit", addTransaction);

  renderDashboard();
  renderTransactions();
}

initializeApp();
