import { Link } from 'react-router-dom';
import { LegalLayout, Section } from '@/components/LegalLayout';
import { SITE } from '@/lib/site';

export default function Terms() {
  const fee = `₦${SITE.listingFeeNaira.toLocaleString('en-NG')}`;
  return (
    <LegalLayout title="Terms of Service">
      <p>
        These terms are the agreement between you and <strong>{SITE.legalName}</strong> ("we", "us"), which runs {SITE.name}. By creating an account or using the
        site you agree to them and to our <Link to="/privacy">Privacy Policy</Link>.
      </p>

      <Section title="1. What SpeedMall is">
        <p>{SITE.name} is a place where independent sellers show discounted products and shoppers find them. When a shopper is interested, they are sent to the seller's WhatsApp to talk directly.</p>
        <p><strong>We are not the seller, and we are not a party to any sale.</strong> We do not take, hold or process buyers' payments, and we do not handle delivery, returns, refunds or warranties. Those are between the buyer and the seller. We do not check every listing and cannot guarantee any product, price, seller or buyer.</p>
      </Section>

      <Section title="2. Your account">
        <ul>
          <li>You must be 18 or older and give accurate information.</li>
          <li>Keep your password private. You are responsible for what happens on your account.</li>
          <li>Your account type (shopper or seller) is chosen once at sign-up.</li>
          <li>You can delete your account at any time from your account page.</li>
        </ul>
      </Section>

      <Section title="3. Buying safely">
        <ul>
          <li>Agree the item, price and delivery with the seller on WhatsApp before you pay, and keep the chat as a record.</li>
          <li>We strongly recommend OPay Shield Pay when the seller is in another city, so that your money is held until you confirm delivery. Shield Pay is a separate service from OPay, with OPay's own terms, fees and rules. We are not affiliated with OPay and are not responsible for it.</li>
          <li>Read our <Link to="/safety">safety tips</Link>. If a seller asks you to pay in a way that feels unsafe, walk away.</li>
        </ul>
      </Section>

      <Section title="4. Selling on SpeedMall">
        <p><strong>Listing fee.</strong> Listings are shown to buyers while your listing fee is paid. The fee is <strong>{fee} per month</strong>, charged by card or direct debit through Paystack as an automatic monthly subscription. You can add products before you subscribe, but they stay hidden until the fee is paid.</p>
        <ul>
          <li><strong>Cancelling:</strong> cancel any time from "Manage billing" in your seller dashboard. No further charges are made, and your listings stay live until the end of the month you have already paid for.</li>
          <li><strong>Failed payments:</strong> if a renewal does not go through, your listings are hidden until you update your payment method.</li>
          <li><strong>Refunds:</strong> the fee for a month already started is not refundable, except where the law requires.</li>
          <li><strong>Changes:</strong> we may change the fee with notice on the site. A change applies from your next renewal.</li>
        </ul>
        <p><strong>Your listings.</strong> You must:</p>
        <ul>
          <li>sell only genuine products that you own or are allowed to sell, using real photos of the actual item;</li>
          <li>show a true sale price, and a "usual price" that is a price you genuinely charge or have charged. No fake discounts;</li>
          <li>keep the number available and your sold-out status up to date;</li>
          <li>reply to interested buyers, deliver what you promise, and deal with returns, complaints, taxes and consumer-protection duties yourself.</li>
        </ul>
        <p>You may not list illegal, stolen, counterfeit, dangerous or adult items, or anything else the law prohibits.</p>
        <p><strong>Verified badge.</strong> We may mark a seller as verified at our discretion. It is not a guarantee of any product, seller or transaction.</p>
      </Section>

      <Section title="5. Your content">
        <p>You keep ownership of the photos and text you upload. You give us permission to store, display and promote them on {SITE.name} for as long as your listing is up. You promise you have the right to upload them.</p>
      </Section>

      <Section title="6. What you must not do">
        <ul>
          <li>Scam, mislead or harass anyone.</li>
          <li>Collect sellers' WhatsApp numbers in bulk, or use bots or scripts on the site.</li>
          <li>Inflate or manipulate views, taps or chat counts.</li>
          <li>Try to break into, overload or reverse-engineer the service.</li>
          <li>Use {SITE.name} to send spam or promote other platforms.</li>
        </ul>
      </Section>

      <Section title="7. Our rights">
        <p>We may remove listings, hide accounts or close accounts that break these terms or put others at risk, with or without notice where needed to protect people. We may change or stop parts of the service.</p>
      </Section>

      <Section title="8. Liability">
        <p>{SITE.name} is provided "as is". To the fullest extent the law allows, we are not responsible for any loss arising from dealings between buyers and sellers, from third-party services such as WhatsApp, Paystack or OPay, or from the site being unavailable. Nothing in these terms limits any right you have under Nigerian law that cannot be limited.</p>
      </Section>

      <Section title="9. Governing law">
        <p>These terms are governed by the laws of the Federal Republic of Nigeria, and the courts of Nigeria can hear any dispute.</p>
      </Section>

      <Section title="10. Changes and contact">
        <p>We may update these terms and will change the date above when we do. Questions: {SITE.contactEmail}.</p>
      </Section>
    </LegalLayout>
  );
}
