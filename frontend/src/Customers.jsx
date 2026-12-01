import { useEffect, useState } from "react";
import { getCustomers, addCustomer } from "./api";

export default function Customers({ onSelect }) {
  const [list, setList] = useState([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getCustomers().then(setList).catch((e) => setError(e.message));
  }, []);

  async function add(e) {
    e.preventDefault();
    setError("");
    try {
      await addCustomer(name, phone);
      setName("");
      setPhone("");
      setList(await getCustomers());
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <h2>Customers</h2>
      <form onSubmit={add}>
        <input placeholder="Customer name" value={name}
               onChange={(e) => setName(e.target.value)} required />
        <input placeholder="Phone number" value={phone}
               onChange={(e) => setPhone(e.target.value)} required />
        <button type="submit">Add customer</button>
      </form>
      {error && <p className="error">{error}</p>}
      <ul className="list">
        {list.length === 0 && <li>No customers yet.</li>}
        {list.map((c) => (
            <li key={c.id} className="clickable" onClick={() => onSelect(c)}>
            <b>{c.name}</b>
            <span>{c.phone}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}