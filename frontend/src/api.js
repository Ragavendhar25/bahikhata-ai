const BASE = "http://127.0.0.1:8000";

export const getToken = () => localStorage.getItem("token");
export const logout = () => localStorage.removeItem("token");

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = "Bearer " + token;

  const res = await fetch(BASE + path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.detail === "string" ? data.detail : "Something went wrong");
  }
  return data;
}

export async function login(username, password) {
  // /login expects form data, not JSON
  const body = new URLSearchParams({ username, password });
  const data = await request("/login", { method: "POST", body });
  localStorage.setItem("token", data.access_token);
}

export function register(shop_name, username, password) {
  return request("/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ shop_name, username, password }),
  });
}

export const getMe = () => request("/me");
export const getCustomers = () => request("/customers");

export const addCustomer = (name, phone) =>
  request("/customers", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, phone }),
  });
const post = (path, payload) =>
  request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const getBalance = (id) => request(`/customers/${id}/balance`);
export const getLedger = (id) => request(`/customers/${id}/ledger`);

export const addPurchase = (customer_id, item, quantity, price) =>
  post("/purchase", {
    customer_id,
    item,
    quantity: Number(quantity),
    price: Number(price),
  });

export const addPayment = (customer_id, amount) =>
  post("/payment", { customer_id, amount: Number(amount) });
export const getBill = (id) => request(`/customers/${id}/bill`);

export function sendVoice(customer_id, blob, language) {
  const form = new FormData();
  form.append("customer_id", customer_id);
  if (language) form.append("language", language);
  form.append("audio", blob, "voice.webm");
  // no Content-Type header here: the browser sets it for file uploads
  return request("/voice-entry", { method: "POST", body: form });
}