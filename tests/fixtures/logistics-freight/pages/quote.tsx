export const metadata = {
  title: "Request a Freight Quote | Meridian Freight Logistics",
  description: "Get a tailored B2B freight or 3PL warehousing quote."
};

export default function QuotePage() {
  return (
    <div>
      <h1>Request a Freight Quote</h1>
      <p>Provide origin, destination, pallet count, and freight mode. Our operations desk responds within 4 business hours.</p>
      <form>
        <input name="company" required />
        <button type="submit">Request Quote</button>
      </form>
    </div>
  );
}
