import "./Wishlist.css";

function formatPrice(value) {
  return new Intl.NumberFormat("en-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

export default function Wishlist({ token, products, loading, message, isError, onRemove }) {
  return (
    <section className="wishlist" id="wishlist" aria-labelledby="wishlist-title">
      <h2 id="wishlist-title">My wishlist</h2>
      {!token ? (
        <p>Log in to save your favorite perfumes.</p>
      ) : loading ? (
        <p role="status">Loading your wishlist…</p>
      ) : products.length === 0 ? (
        <p>Your wishlist is empty. Save a perfume to keep it close.</p>
      ) : (
        <ul className="wishlist-items">
          {products.map((product) => (
            <li key={product.id} className="wishlist-item">
              {product.imageUrl && <img src={product.imageUrl} alt="" loading="lazy" />}
              <div>
                <h3>{product.name}</h3>
                <p>{formatPrice(product.price)}</p>
                {product.scentNotes?.length > 0 && <p>{product.scentNotes.join(" · ")}</p>}
              </div>
              <button type="button" onClick={() => onRemove(String(product.id))}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      {message && <p className={isError ? "wishlist-message error" : "wishlist-message"} role="status">{message}</p>}
    </section>
  );
}
