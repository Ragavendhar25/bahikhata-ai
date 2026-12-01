import { useEffect, useState } from "react";
import { getBalance, getLedger, addPurchase, addPayment, getBill } from "./api";
import VoiceEntry from "./VoiceEntry";

export default function CustomerDetail({ customer, onBack }) {
  const [balance, setBalance] = useState(null);
  const [ledger, setLedger] = useState([]);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");

  const [item, setItem] = useState("");
  const [qty, setQty] = useState("");
  const [price, setPrice] = useState("");
  const [amount, setAmount] = useState("");

  useEffect(() => {
    Promise.all([getBalance(customer.id), getLedger(customer.id)])
      .then(([b, l]) => { setBalance(b); setLedger(l); })
      .catch((e) => setError(e.message));
  }, [customer.id, version]);

  async function savePurchase(e) {
    e.preventDefault();
    setError("");
    try {
      await addPurchase(customer.id, item, qty, price);
      setItem(""); setQty(""); setPrice("");
      setVersion((v) => v + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  async function savePayment(e) {
    e.preventDefault();
    setError("");
    try {
      await addPayment(customer.id, amount);
      setAmount("");
      setVersion((v) => v + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  async function sendBill() {
    setError("");
    try {
      const b = await getBill(customer.id);
      window.open(b.whatsapp_link, "_blank");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <button className="secondary small" onClick={onBack}>← Back</button>
      <h2>{customer.name}</h2>
      <p className="muted">{customer.phone}</p>

      {balance && (
        <div className="balance">
          <div>Bought: ₹{balance.bought}</div>
          <div>Paid: ₹{balance.paid}</div>
          <div className={"big " + balance.status}>
            {balance.status === "advance"
              ? `Advance: ₹${Math.abs(balance.balance_due)}`
              : balance.status === "settled"
              ? "Settled"
              : `Due: ₹${balance.balance_due}`}
          </div>
        </div>
      )}

      <button onClick={sendBill}>Send bill on WhatsApp</button>

      <VoiceEntry customerId={customer.id} onSaved={() => setVersion((v) => v + 1)} />

      <h3>Add purchase</h3>
      <form onSubmit={savePurchase}>
        <div className="row">
          <input placeholder="Item" value={item}
                 onChange={(e) => setItem(e.target.value)} required />
          <input type="number" step="any" placeholder="Qty" value={qty}
                 onChange={(e) => setQty(e.target.value)} required />
          <input type="number" step="any" placeholder="Price" value={price}
                 onChange={(e) => setPrice(e.target.value)} required />
        </div>
        <button type="submit">Save purchase</button>
      </form>

      <h3>Add payment</h3>
      <form onSubmit={savePayment}>
        <input type="number" step="any" placeholder="Amount paid" value={amount}
               onChange={(e) => setAmount(e.target.value)} required />
        <button type="submit">Save payment</button>
      </form>

      {error && <p className="error">{error}</p>}

      <h3>Ledger</h3>
      <ul className="list">
        {ledger.length === 0 && <li>No entries yet.</li>}
        {ledger.map((e) => (
          <li key={e.id}>
            <div>
              <b>{e.entry_type === "purchase" ? e.item : "Payment"}</b>
              {e.entry_type === "purchase" && (
                <span className="muted"> {e.quantity} × ₹{e.price}</span>
              )}
              <div className="muted small-text">
                {new Date(e.created_at).toLocaleString()}
              </div>
            </div>
            <b className={e.entry_type === "payment" ? "settled" : ""}>
              {e.entry_type === "payment" ? "−" : "+"}₹{e.total}
            </b>
          </li>
        ))}
      </ul>
    </div>
  );
}