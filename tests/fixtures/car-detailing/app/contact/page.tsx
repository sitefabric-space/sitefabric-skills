export const metadata = {
  title: "Contact & Booking | Apex Gloss Auto Detailing",
  description: "Book car detailing or ceramic coating."
};

export default function ContactPage() {
  return (
    <div>
      <h1>Contact Apex Gloss Auto Detailing</h1>
      <p>Call +1-555-0101 or email bookings@apexgloss.example.com. Open Monday to Saturday 8am-5pm. We respond within 2 business hours.</p>
      <p>By submitting this form you agree to our privacy policy. Thank you confirmation is shown immediately upon submission.</p>
      <form>
        <input name="name" required />
        <button type="submit">Request Booking</button>
      </form>
    </div>
  );
}
