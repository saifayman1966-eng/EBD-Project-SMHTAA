import { useEffect, useState } from "react";
import "./ShoppingBag.css";

const ORDERS_API = "http://localhost:3000/api/orders";
const priceFormat = new Intl.NumberFormat("en-EG", { style: "currency", currency: "EGP" });

async function requestOrders(token, path, options = {}) {
  const response = await fetch(`${ORDERS_API}${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...options.headers },
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message);
  return data;
}

function OrderCancellation({ order, token }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(null);
  const status = order.cancellationStatus ?? submitted?.cancellationStatus;

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    const trimmedReason = reason.trim();
    if (!trimmedReason || trimmedReason.length > 500) {
      setError("Enter a reason of 1 to 500 characters.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const data = await requestOrders(token, `/${order.id}/cancellation-requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: trimmedReason }),
      });
      setSubmitted(data);
    } catch (requestError) {
      setError(requestError.message || "Could not submit your cancellation request.");
    } finally {
      setBusy(false);
    }
  }

  if (status) {
    return (
      <p className="bag-message" role="status">
        {submitted?.message} Cancellation request status: {status}.
      </p>
    );
  }
  if (order.status !== "placed") return null;

  return (
    <form className="checkout-form" onSubmit={handleSubmit}>
      <label>
        Reason for cancellation
        <textarea
          rows="2"
          required
          maxLength={500}
          value={reason}
          disabled={busy}
          onChange={(event) => setReason(event.target.value)}
        />
      </label>
      <button className="checkout-button" type="submit" disabled={busy}>
        {busy ? "Submitting…" : "Request cancellation"}
      </button>
      {error && <p className="bag-message error" role="alert">{error}</p>}
    </form>
  );
}

export default function Orders({ token, latestOrderId }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    requestOrders(token, "", { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setOrders(data.orders);
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(requestError.message || "Could not load your orders.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, latestOrderId]);

  return (
    <section className="shopping-bag" aria-labelledby="orders-title">
      <h2 id="orders-title">Your orders</h2>
      {loading && <p role="status">Loading your orders…</p>}
      {error && <p className="bag-message error" role="alert">{error}</p>}
      {!loading && !error && orders.length === 0 && <p>You have no orders yet.</p>}
      {orders.map((order) => (
        <article className="checkout-form" key={order.id}>
          <h3>Order {order.id}</h3>
          <p>{new Date(order.createdAt).toLocaleDateString()} · {priceFormat.format(order.total)} · {order.status}</p>
          <ul>
            {order.items.map((item, index) => (
              <li key={index}>{item.name} × {item.quantity}</li>
            ))}
          </ul>
          <OrderCancellation order={order} token={token} />
        </article>
      ))}
    </section>
  );
}