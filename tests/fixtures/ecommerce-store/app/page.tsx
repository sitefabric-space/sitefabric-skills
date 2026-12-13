export const metadata = {
  title: "Northwind Outdoor Gear | Online Store",
  description: "E-commerce online store for hiking packs, tents, and trail equipment with free shipping over $99."
};

export default function HomePage() {
  return (
    <div>
      <h1>Northwind Outdoor Gear Online Store</h1>
      <p>Shop durable trail gear with fast dispatch, free shipping over $99, and 30-day hassle-free returns. Add to cart and checkout securely.</p>
      <a href="/shop">Shop Catalog</a>
      <a href="/shipping-policy">Shipping Policy</a>
      <a href="/returns">Returns</a>
      <a href="/privacy-policy">Privacy Policy</a>
      <a href="/terms">Terms</a>
      <a href="/contact">Support</a>
    </div>
  );
}
