import { useState } from "react";
import "./ShoppingBag.css";

function formatPrice(value) {
  return new Intl.NumberFormat("en-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

export default function ShoppingBag({
  token,
  cart,
  loading,
  busy,
  message,
  isError,
  onQuantityChange,
  onRemove,
  onCheckout,
}) {
  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  function handleCheckout(event) {
    event.preventDefault();
    onCheckout({ recipientName, phone, address });
  }

  return (
    <section className="shopping-bag" id="shopping-bag" aria-labelledby="shopping-bag-title">
      <h2 id="shopping-bag-title">Shopping bag</h2>

      {!token ? (
        <p>Log in to add perfumes and place an order.</p>
      ) : loading ? (
        <p role="status">Loading your shopping bag…</p>
      ) : cart.items.length === 0 ? (
        <p>Your bag is empty. Add a perfume to get started.</p>
      ) : (
        <>
          <ul className="bag-items">
            {cart.items.map((item) => (
              <li className="bag-item" key={item.productId}>
                <div className="bag-item__info">
                  <h3>{item.name}</h3>
                  <p>{formatPrice(item.price)} each</p>
                  {item.scentNotes?.length > 0 && (
                    <p className="bag-item__notes">{item.scentNotes.join(" · ")}</p>
                  )}
                </div>
                <label className="bag-quantity">
                  Quantity
                  <input
                    aria-label={`Quantity for ${item.name}`}
                    type="number"
                    min="1"
                    max={item.stock}
                    value={item.quantity}
                    disabled={busy}
                    onChange={(event) => {
                      const quantity = Number(event.target.value);
                      if (Number.isInteger(quantity) && quantity > 0) {
                        onQuantityChange(item.productId, quantity);
                      }
                    }}
                  />
                </label>
                <strong className="bag-item__total">{formatPrice(item.lineTotal)}</strong>
                <button
                  className="bag-remove"
                  type="button"
                  disabled={busy}
                  onClick={() => onRemove(item.productId)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>

          <p className="bag-subtotal">Subtotal: <strong>{formatPrice(cart.subtotal)}</strong></p>
          <form className="checkout-form" onSubmit={handleCheckout}>
            <h3>Delivery details</h3>
            <label>
              Recipient name
              <input
                autoComplete="name"
                value={recipientName}
                onChange={(event) => setRecipientName(event.target.value)}
                required
              />
            </label>
            <label>
              Phone number
              <input
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                required
              />
            </label>
            <label>
              Delivery address
              <textarea
                autoComplete="street-address"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                required
                rows="3"
              />
            </label>
            <button className="checkout-button" type="submit" disabled={busy || !cart.items.length}>
              {busy ? "Processing…" : "Place order"}
            </button>
          </form>
        </>
      )}

      {message && (
        <p className={isError ? "bag-message error" : "bag-message"} role="status">
          {message}
        </p>
      )}
    </section>
  );
}
