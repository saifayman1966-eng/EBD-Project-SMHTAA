import { useState } from "react";
import ProductList from "./components/ProductList.jsx";
import PerfumeFinder from "./components/PerfumeFinder.jsx";
import "./auth.css";

const AUTH_API = "http://localhost:3000/api/auth";

export default function App() {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [token, setToken] = useState(
    () => localStorage.getItem("mystaToken") || ""
  );

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setIsError(false);

    const endpoint = mode === "register" ? "register" : "login";
    const details =
      mode === "register" ? { name, email, password } : { email, password };

    try {
      const response = await fetch(`${AUTH_API}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(details),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "The request failed.");
      }

      localStorage.setItem("mystaToken", data.token);
      setToken(data.token);
      setMessage(
        mode === "register"
          ? "Your account was created."
          : "You are logged in."
      );
    } catch (error) {
      setIsError(true);
      setMessage(error.message || "Could not connect to the server.");
    }
  }

  function logOut() {
    localStorage.removeItem("mystaToken");
    setToken("");
    setMessage("");
    setPassword("");
  }

  return (
    <>
      <section className="auth-section">
        <h2>My Mysta Account</h2>

        {token ? (
          <>
            <p>You are logged in.</p>
            <button type="button" onClick={logOut}>
              Log out
            </button>
          </>
        ) : (
          <>
            <h3>{mode === "register" ? "Create an account" : "Log in"}</h3>

            <form onSubmit={handleSubmit}>
              {mode === "register" && (
                <label>
                  Name
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                  />
                </label>
              )}

              <label>
                Email
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>

              <label>
                Password
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </label>

              <button type="submit">
                {mode === "register" ? "Create account" : "Log in"}
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setMode(mode === "register" ? "login" : "register");
                setMessage("");
              }}
            >
              {mode === "register"
                ? "Already have an account? Log in"
                : "New to Mysta? Create an account"}
            </button>
          </>
        )}

        {message && (
          <p role="status" style={{ color: isError ? "red" : "green" }}>
            {message}
          </p>
        )}
      </section>

      {token ? (
        <PerfumeFinder token={token} />
      ) : (
        <section className="auth-section">
          <h2>Find your fragrance</h2>
          <p>Log in to take the scent questionnaire and save your preferences.</p>
        </section>
      )}

      <ProductList />
    </>
  );
}
