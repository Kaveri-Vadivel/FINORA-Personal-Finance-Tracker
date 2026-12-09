const API = "http://localhost:5000/transactions";
const list = document.getElementById("list");

async function loadTransactions() {
  const res = await fetch(API);
  const data = await res.json();

  list.innerHTML = "";
  let income = 0, expense = 0;

  data.forEach(t => {
    if (t.type === "income") income += t.amount;
    else expense += t.amount;

    const li = document.createElement("li");
    li.style.color = t.type === "income" ? "green" : "red";
    li.innerHTML = `
    ${t.description} - ₹${t.amount}
    <button onclick="deleteTx('${t._id}')">X</button>
`;
    list.appendChild(li);
  });

  document.getElementById("income").innerText = income;
  document.getElementById("expense").innerText = expense;
  document.getElementById("balance").innerText = income - expense;
}

document.getElementById("form").addEventListener("submit", async e => {
  e.preventDefault();

  const tx = {
    amount: +amount.value,
    type: type.value,
    category: category.value,
    description: description.value
  };

  await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(tx)
  });

  e.target.reset();
  loadTransactions();
});

async function deleteTx(id) {
  await fetch(`${API}/${id}`, { method: "DELETE" });
  loadTransactions();
}

loadTransactions();