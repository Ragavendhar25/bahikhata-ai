import { useState } from "react";
import { login, register } from "./api";

export default function Login({ onLoggedIn }) {
  const [isRegister, setIsRegister] = useState(false);
  const [shopName, setShopName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      if (isRegister) await register(shopName, username, password);
      await login(username, password);
      onLoggedIn();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="card">
      <h1>BahiKhata.AI</h1>
      <h2>{isRegister ? "Register your shop" : "Shop login"}</h2>
      <form onSubmit={submit}>
        {isRegister && (
          <input placeholder="Shop name" value={shopName}
                 onChange={(e) => setShopName(e.target.value)} required />
        )}
        <input placeholder="Username" value={username}
               onChange={(e) => setUsername(e.target.value)} required />
        <input type="password" placeholder="Password" value={password}
               onChange={(e) => setPassword(e.target.value)} required />
        <button type="submit">{isRegister ? "Register and login" : "Login"}</button>
      </form>
      {error && <p className="error">{error}</p>}
      <p className="link" onClick={() => setIsRegister(!isRegister)}>
        {isRegister ? "Already have a shop? Login" : "New shop? Register"}
      </p>
    </div>
  );
}