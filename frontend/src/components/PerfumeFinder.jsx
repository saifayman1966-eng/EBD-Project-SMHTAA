import { useState } from "react";
import ProductCard from "./ProductCard.jsx";
import "./PerfumeFinder.css";

const API_URL = "http://localhost:3000/api/fragrance-profile";
const PREFERENCES = [
  { value: "sweet", label: "Sweet" },
  { value: "fresh", label: "Fresh" },
  { value: "woody", label: "Woody" },
  { value: "floral", label: "Floral" },
  { value: "citrus", label: "Citrus" },
  { value: "spicy", label: "Spicy" },
];

export default function PerfumeFinder({ token, onAddToCart }) {
  const [selected, setSelected] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  function togglePreference(value) {
    setSelected((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value]
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setIsError(false);
    setLoading(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ preferences: selected }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not get recommendations.");

      setRecommendations(data.recommendations || []);
      setMessage(data.message || `Saved your preferences: ${data.preferences.join(", ")}.`);
    } catch (error) {
      setRecommendations([]);
      setIsError(true);
      setMessage(error.message || "Could not connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="perfume-finder" aria-labelledby="finder-title">
      <h2 id="finder-title">Find your fragrance</h2>
      <p>Choose the scent styles you enjoy and we’ll suggest matching perfumes.</p>

      <form onSubmit={handleSubmit}>
        <fieldset className="finder-options">
          <legend>Which scents do you like? Choose one or more.</legend>
          {PREFERENCES.map(({ value, label }) => (
            <label className="finder-option" key={value}>
              <input
                type="checkbox"
                value={value}
                checked={selected.includes(value)}
                onChange={() => togglePreference(value)}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        <button type="submit" disabled={!selected.length || loading}>
          {loading ? "Finding perfumes…" : "Show my recommendations"}
        </button>
      </form>

      {message && (
        <p className={isError ? "finder-message error" : "finder-message"} role="status">
          {message}
        </p>
      )}

      {recommendations.length > 0 && (
        <div className="finder-results">
          <h3>Your recommendations</h3>
          <div className="product-grid">
            {recommendations.map((product) => (
              <div key={product._id}>
                <ProductCard product={product} onAddToCart={onAddToCart} />
                <p className="matched-preferences">
                  Matches: {product.matchedPreferences.join(", ")}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
