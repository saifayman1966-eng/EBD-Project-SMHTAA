import { useEffect, useState } from "react";
import "./ProductReviews.css";

const PRODUCTS_URL = "http://localhost:3000/api/products";
const REVIEWS_API = "http://localhost:3000/api/reviews";

function Stars({ value }) {
  return (
    <span className="review-stars" aria-label={`${value} out of 5 stars`}>
      {"★".repeat(value)}
      <span className="review-stars__empty">{"★".repeat(5 - value)}</span>
    </span>
  );
}

export default function ProductReviews({ token }) {
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState("");
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({ count: 0, average: 0 });
  const [loading, setLoading] = useState(false);

  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  // Load the perfume list for the dropdown
  useEffect(() => {
    fetch(PRODUCTS_URL)
      .then((response) => response.json())
      .then((data) => {
        const list = (data.products || []).filter((p) => p.isActive !== false);
        setProducts(list);
        if (list.length) setProductId(list[0]._id);
      })
      .catch(() => setProducts([]));
  }, []);

  // Load reviews whenever the chosen perfume changes
  useEffect(() => {
    if (!productId) return undefined;
    let cancelled = false;
    setLoading(true);
    setMessage("");

    fetch(`${REVIEWS_API}/product/${productId}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Could not load reviews.");
        if (!cancelled) {
          setReviews(data.reviews);
          setSummary(data.summary);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setReviews([]);
          setSummary({ count: 0, average: 0 });
          setIsError(true);
          setMessage(error.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [productId]);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setIsError(false);

    if (!rating) {
      setIsError(true);
      setMessage("Choose a rating from 1 to 5 stars.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(REVIEWS_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ productId, rating, comment }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not save your review.");

      const nextReviews = [data.review, ...reviews];
      const total = nextReviews.reduce((sum, r) => sum + r.rating, 0);
      setReviews(nextReviews);
      setSummary({
        count: nextReviews.length,
        average: Math.round((total / nextReviews.length) * 10) / 10,
      });
      setRating(0);
      setComment("");
      setMessage(data.message);
    } catch (error) {
      setIsError(true);
      setMessage(error.message || "Could not connect to the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="reviews" id="reviews" aria-labelledby="reviews-heading">
      <h2 id="reviews-heading">Customer reviews</h2>

      <label className="reviews__picker">
        Perfume
        <select value={productId} onChange={(event) => setProductId(event.target.value)}>
          {products.map((product) => (
            <option key={product._id} value={product._id}>
              {product.name}
            </option>
          ))}
        </select>
      </label>

      <p className="reviews__summary">
        {summary.count ? (
          <>
            <Stars value={Math.round(summary.average)} />{" "}
            <strong>{summary.average}</strong> out of 5 · {summary.count}{" "}
            {summary.count === 1 ? "review" : "reviews"}
          </>
        ) : (
          "No reviews yet."
        )}
      </p>

      <div className="reviews__layout">
        {/* Review form */}
        <div className="review-form-box">
          <h3>Write a review</h3>
          {token ? (
            <form className="review-form" onSubmit={handleSubmit}>
              <div className="star-picker" role="radiogroup" aria-label="Your rating">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={rating === value}
                    aria-label={`${value} star${value > 1 ? "s" : ""}`}
                    className={value <= (hoverRating || rating) ? "is-on" : ""}
                    onClick={() => setRating(value)}
                    onMouseEnter={() => setHoverRating(value)}
                    onMouseLeave={() => setHoverRating(0)}
                  >
                    ★
                  </button>
                ))}
              </div>

              <label>
                Your comment
                <textarea
                  rows="4"
                  maxLength="1000"
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder="How does it smell? How long does it last?"
                  required
                />
              </label>

              <button className="review-submit" type="submit" disabled={busy || !productId}>
                {busy ? "Saving..." : "Submit review"}
              </button>
              <p className="review-hint">You can review perfumes you have bought.</p>
            </form>
          ) : (
            <p>Log in to write a review.</p>
          )}

          {message && (
            <p role="status" className={isError ? "review-msg is-error" : "review-msg"}>
              {message}
            </p>
          )}
        </div>

        {/* Review list */}
        <div className="review-list">
          {loading ? (
            <p>Loading reviews...</p>
          ) : (
            reviews.map((review) => (
              <article key={review.id} className="review-item">
                <div className="review-item__head">
                  <strong>{review.userName}</strong>
                  <Stars value={review.rating} />
                </div>
                <p>{review.comment}</p>
                <time dateTime={review.createdAt}>
                  {new Date(review.createdAt).toLocaleDateString()}
                </time>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
