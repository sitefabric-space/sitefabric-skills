export const metadata = {
  title: "Contact | Bayside Sparkle Home Cleaning",
  description: "Request a Melbourne house cleaning quote."
};

export default function ContactPage() {
  return (
    <div>
      <h1>Contact Us</h1>
      <p>Call us on 03 9000 0000 or email hello@baysidesparkle.example.com.au for a house cleaning quote.</p>
      <form>
        <input name="full_name" required />
        <button type="submit">Send</button>
      </form>
    </div>
  );
}
