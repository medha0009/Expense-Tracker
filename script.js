// ===== Select DOM Elements =====
const form = document.getElementById("transaction-form");
const dateInput = document.getElementById("date");
const amountInput = document.getElementById("amount");
const descriptionInput = document.getElementById("description");
const categoryInput = document.getElementById("category");
const typeIncomeBtn = document.getElementById("type-income");
const typeExpenseBtn = document.getElementById("type-expense");
const submitBtn = document.getElementById("submit-btn");
const clearBtn = document.getElementById("clear-btn");
const errorEl = document.getElementById("error");

const tableBody = document.querySelector("#tx-table tbody");
const totalIncomeEl = document.getElementById("total-income");
const totalExpensesEl = document.getElementById("total-expenses");
const netBalanceEl = document.getElementById("net-balance");
const countEl = document.getElementById("count");

const filterCategory = document.getElementById("filter-category");
const clearStorageBtn = document.getElementById("clear-storage");
const exportJsonBtn = document.getElementById("export-json");
const importJsonInput = document.getElementById("import-json");
const downloadCsvBtn = document.getElementById("download-csv");

// ===== State =====
let transactions = JSON.parse(localStorage.getItem("transactions")) || [];
let editId = null;
let transactionType = "income";

// ===== Chart.js Setup =====
const ctx = document.getElementById("expense-chart").getContext("2d");
const expenseChart = new Chart(ctx, {
  type: "pie",
  data: {
    labels: [],
    datasets: [
      {
        data: [],
        backgroundColor: [],
      },
    ],
  },
});

// ===== Utils =====
function randomColor() {
  return `hsl(${Math.floor(Math.random() * 360)}, 70%, 60%)`;
}

function saveToStorage() {
  localStorage.setItem("transactions", JSON.stringify(transactions));
}

// ===== Rendering =====
function render() {
  const selectedFilter = filterCategory.value;

  // Transactions list
  tableBody.innerHTML = "";
  let filtered = transactions;
  if (selectedFilter !== "all") {
    filtered = transactions.filter((t) => t.category === selectedFilter);
  }

  filtered.forEach((t) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${t.date}</td>
      <td>${t.description}</td>
      <td>${t.category}</td>
      <td class="${t.type}">${t.type === "income" ? "+" : "-"}₹${t.amount.toFixed(
      2
    )}</td>
      <td>
        <button onclick="editTransaction(${t.id})">✏️</button>
        <button onclick="deleteTransaction(${t.id})">❌</button>
      </td>
    `;
    tableBody.appendChild(row);
  });

  // Totals
  const income = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);
  const expenses = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  totalIncomeEl.textContent = `₹${income.toFixed(2)}`;
  totalExpensesEl.textContent = `₹${expenses.toFixed(2)}`;
  netBalanceEl.textContent = `₹${(income - expenses).toFixed(2)}`;
  countEl.textContent = `${filtered.length} transaction(s)`;

  // Chart
  const categories = [...new Set(transactions.map((t) => t.category))];
  const data = categories.map((c) =>
    transactions
      .filter((t) => t.category === c && t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0)
  );

  expenseChart.data.labels = categories;
  expenseChart.data.datasets[0].data = data;
  expenseChart.data.datasets[0].backgroundColor = categories.map(() =>
    randomColor()
  );
  expenseChart.update();

  // Update filter dropdown but keep selection
  filterCategory.innerHTML = `<option value="all">All</option>`;
  categories.forEach((c) => {
    const option = document.createElement("option");
    option.value = c;
    option.textContent = c;
    if (c === selectedFilter) option.selected = true;
    filterCategory.appendChild(option);
  });
}

// ===== Form Submit =====
form.addEventListener("submit", (e) => {
  e.preventDefault();
  errorEl.textContent = "";

  const date = dateInput.value;
  const amount = parseFloat(amountInput.value);
  const description = descriptionInput.value.trim();
  const category = categoryInput.value;

  if (!date || !amount || !description || !category) {
    errorEl.textContent = "Please fill in all fields.";
    return;
  }
  if (amount <= 0) {
    errorEl.textContent = "Amount must be greater than zero.";
    return;
  }

  if (editId) {
    transactions = transactions.map((t) =>
      t.id === editId
        ? { ...t, date, amount, description, category, type: transactionType }
        : t
    );
    editId = null;
    submitBtn.textContent = "Add Transaction";
  } else {
    transactions.push({
      id: Date.now(),
      date,
      amount,
      description,
      category,
      type: transactionType,
    });
  }

  saveToStorage();
  render();
  form.reset();
});

// ===== Transaction Actions =====
function deleteTransaction(id) {
  transactions = transactions.filter((t) => t.id !== id);
  saveToStorage();
  render();
}

function editTransaction(id) {
  const tx = transactions.find((t) => t.id === id);
  if (!tx) return;

  dateInput.value = tx.date;
  amountInput.value = tx.amount;
  descriptionInput.value = tx.description;
  categoryInput.value = tx.category;

  transactionType = tx.type;
  typeIncomeBtn.classList.toggle("active", tx.type === "income");
  typeExpenseBtn.classList.toggle("active", tx.type === "expense");

  editId = id;
  submitBtn.textContent = "Update Transaction";
}

// ===== Type Toggle =====
typeIncomeBtn.addEventListener("click", () => {
  transactionType = "income";
  typeIncomeBtn.classList.add("active");
  typeExpenseBtn.classList.remove("active");
});
typeExpenseBtn.addEventListener("click", () => {
  transactionType = "expense";
  typeExpenseBtn.classList.add("active");
  typeIncomeBtn.classList.remove("active");
});

// ===== Other Actions =====
clearBtn.addEventListener("click", () => {
  form.reset();
  editId = null;
  submitBtn.textContent = "Add Transaction";
});

clearStorageBtn.addEventListener("click", () => {
  if (confirm("Are you sure you want to delete all data?")) {
    transactions = [];
    saveToStorage();
    render();
  }
});

exportJsonBtn.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(transactions, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "transactions.json";
  a.click();
  URL.revokeObjectURL(url);
});

importJsonInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      transactions = JSON.parse(event.target.result);
      saveToStorage();
      render();
    } catch {
      alert("Invalid JSON file.");
    }
  };
  reader.readAsText(file);
});

downloadCsvBtn.addEventListener("click", () => {
  if (transactions.length === 0) {
    alert("No data to export!");
    return;
  }
  const header = "Date,Description,Category,Amount,Type\n";
  const rows = transactions
    .map(
      (t) =>
        `${t.date},"${t.description}",${t.category},${t.amount},${t.type}`
    )
    .join("\n");
  const csv = header + rows;

  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "transactions.csv";
  a.click();
  URL.revokeObjectURL(url);
});

// ===== Filter Event =====
filterCategory.addEventListener("change", render);

// ===== Init =====
render();
