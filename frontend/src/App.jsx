import { useEffect, useState } from "react";
import Login from "./Login";
import Customers from "./Customers";
import CustomerDetail from "./CustomerDetail";
import { getMe, getToken, logout } from "./api";

export default function App() {
  const [shop, setShop] = useState(null);
  const [selected, setSelected] = useState(null);

  function loadShop() {
    getMe().then(setShop).catch(() => { logout(); setShop(null); });
  }

  useEffect(() => { if (getToken()) loadShop(); }, []);

  function doLogout() {
    logout();
    setShop(null);
    setSelected(null);
  }

  if (!shop) return <Login onLoggedIn={loadShop} />;

  return (
    <div className="card">
      <h1>{shop.shop_name}</h1>
      {selected ? (
        <CustomerDetail customer={selected} onBack={() => setSelected(null)} />
      ) : (
        <Customers onSelect={setSelected} />
      )}
      <button className="secondary" onClick={doLogout}>Logout</button>
    </div>
  );
}
export const getBill = (id) => request(`/customers/${id}/bill`);

export function sendVoice(customer_id, blob, language) {
  const form = new FormData();
  form.append("customer_id", customer_id);
  if (language) form.append("language", language);
  form.append("audio", blob, "voice.webm");
  // no Content-Type header here: the browser sets it for file uploads
  return request("/voice-entry", { method: "POST", body: form });
}