const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const getToken = () => localStorage.getItem("finoraToken");

const apiRequest = async (endpoint, options = {}) => {
  const token = getToken();

  const headers = {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
};

export const registerUser = (userData) =>
  apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify(userData),
  });

export const loginUser = (credentials) =>
  apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });

export const getTransactions = () =>
  apiRequest("/transactions");

export const addTransaction = (transaction) =>
  apiRequest("/transactions", {
    method: "POST",
    body: JSON.stringify(transaction),
  });

export const updateTransaction = (id, transaction) =>
  apiRequest(`/transactions/${id}`, {
    method: "PUT",
    body: JSON.stringify(transaction),
  });

export const deleteTransaction = (id) =>
  apiRequest(`/transactions/${id}`, {
    method: "DELETE",
  });