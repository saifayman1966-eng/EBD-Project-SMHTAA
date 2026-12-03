


export default function ProductCard({
  product,
  onAddToCart,
  onRequestRestock,
  onToggleWishlist,
  isWishlisted = false,
}) {
  const productId = product?._id ?? product?.id;
  const inStock = Number(product?.stock) > 0;

  return (
    <article className="product-card">
      {product.imageUrl && (
        <img
          src={product.imageUrl}
          alt={product.name}
          className="product-image"
        />
      )}

      <h3>{product.name}</h3>
      <p>{product.description}</p>
      <p>{Number(product.price).toLocaleString("en-EG")} EGP</p>

      <button
        type="button"
        onClick={() => onToggleWishlist?.(productId)}
        disabled={!productId || !onToggleWishlist}
      >
        {isWishlisted ? "♥ Saved" : "♡ Wishlist"}
      </button>

      {inStock ? (
        <button
          type="button"
          onClick={() => onAddToCart?.(productId)}
          disabled={!productId || !onAddToCart}
        >
          Add to bag
        </button>
      ) : (
        <>
          <p>Out of stock</p>
          <button
            type="button"
            onClick={() => onRequestRestock?.(productId)}
            disabled={!productId || !onRequestRestock}
          >
            Notify me
          </button>
        </>
      )}
    </article>
  );
}
