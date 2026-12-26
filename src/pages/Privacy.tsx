import { LegalLayout, Section } from '@/components/LegalLayout';
import { SITE } from '@/lib/site';
import { Link } from 'react-router-dom';

export default function Privacy() {
  return (
    <LegalLayout title="Privacy Policy">
      <p>
        This policy explains what personal data {SITE.name} collects, why, who sees it, how long we keep it, and the choices you have.
        {SITE.name} is operated by <strong>{SITE.legalName}</strong> ("we", "us"), the data controller for the information described here. We handle
        your data in line with the Nigeria Data Protection Act 2023 (NDPA).
      </p>

      <Section title="1. What we collect">
        <p><strong>When you create an account (everyone):</strong></p>
        <ul>
          <li>Email address and password. We never store your password itself, only a salted, one-way hash, so nobody at {SITE.name} can read it.</li>
          <li>Display name, avatar, city, and the shopping interests you pick (these decide which mall you land in).</li>
          <li>Whether you are a shopper or a seller, when you joined, and which version of these documents you accepted and when.</li>
          <li>Gender, <strong>only if you are a shopper and choose to give it</strong>. It is optional, and we do not ask sellers for it.</li>
        </ul>
        <p><strong>If you are a seller, also:</strong></p>
        <ul>
          <li>Your WhatsApp number.</li>
          <li>Your listings: titles, descriptions, prices, number available, and the photos you upload.</li>
          <li>Whether we have marked you as a verified seller.</li>
          <li>Billing status for the monthly listing fee: whether you are subscribed, the date you are paid up to, your Paystack customer and subscription codes, and your last payment reference. <strong>We never see or store your card or bank details.</strong> You enter those on Paystack's own page.</li>
        </ul>
        <p><strong>Activity on the site:</strong></p>
        <ul>
          <li>When someone views or taps a product we record the product, the type of action, the time, a random ID stored in your browser (to avoid counting you twice), and your account ID if you are signed in.</li>
          <li>When you tap "Continue to WhatsApp" we record the product, the time and your account ID, and we show you the seller's number.</li>
        </ul>
        <p><strong>Technical data:</strong> to stop abuse we briefly keep your IP address (and the email you typed when signing in) in short-lived rate-limit records. Our hosting provider, Cloudflare, also processes your IP address and request details to deliver the site and keep it secure.</p>
        <p>We do <strong>not</strong> see or store your WhatsApp conversations. They happen on WhatsApp.</p>
      </Section>

      <Section title="2. Why we use it, and our legal basis">
        <table>
          <thead><tr><th>Purpose</th><th>Legal basis (NDPA)</th></tr></thead>
          <tbody>
            <tr><td>Create and run your account, show listings, connect buyers with sellers</td><td>Performing our contract with you</td></tr>
            <tr><td>Charge and manage sellers' monthly listing fee through Paystack</td><td>Performing our contract with you</td></tr>
            <tr><td>Show sellers counts of views, taps and chats on their listings</td><td>Our legitimate interest in giving sellers useful numbers</td></tr>
            <tr><td>Prevent fake accounts, spam, scraping of seller numbers and manipulated counts</td><td>Our legitimate interest in keeping the platform safe</td></tr>
            <tr><td>Keep records and respond to lawful requests</td><td>Legal obligation</td></tr>
            <tr><td>Optional details such as gender; accepting these documents at sign-up</td><td>Your consent, which you can withdraw (see section 7)</td></tr>
          </tbody>
        </table>
        <p>We do not sell your personal data, we do not show advertising, and we do not make automated decisions about you that have legal or similarly significant effects.</p>
      </Section>

      <Section title="3. Who can see your data">
        <ul>
          <li><strong>Public:</strong> a seller's display name, avatar, city, verified badge, join date, listings (with photos and prices) and totals of views, taps and chats. Shoppers' profiles are private.</li>
          <li><strong>Seller WhatsApp numbers are not public.</strong> A number is only released to a signed-in user who taps "Continue to WhatsApp", and the number of times a user can do this is limited.</li>
          <li><strong>Sellers do not see who viewed or tapped their listings</strong>, only counts. If you message a seller on WhatsApp, the seller will see your WhatsApp number and name, because that is how WhatsApp works.</li>
          <li><strong>Our admins</strong> can see accounts, listings and activity counts to run and moderate the platform. They cannot see passwords.</li>
        </ul>
      </Section>

      <Section title="4. Service providers we use">
        <ul>
          <li><strong>Cloudflare</strong>: hosting, our database, photo storage and network security.</li>
          <li><strong>Paystack</strong>: processes sellers' listing-fee payments. Paystack is responsible for the card and bank details you give it, under its own privacy policy.</li>
          <li><strong>WhatsApp (Meta)</strong>: when you continue to WhatsApp, your chat is governed by WhatsApp's own terms and privacy policy.</li>
          <li><strong>OPay</strong>: we mention OPay Shield Pay as a safety suggestion. We do not share any of your data with OPay, and we are not affiliated with it.</li>
        </ul>
        <p>We may also disclose information when the law, a court or a regulator requires it, or to protect people from fraud or harm.</p>
        <p>These providers may process data in countries outside Nigeria. We only share what is needed to provide the service and choose providers that commit to protecting personal data.</p>
      </Section>

      <Section title="5. Cookies and similar technology">
        <ul>
          <li><strong>Sign-in cookie</strong> (essential): keeps you signed in for up to 30 days, or until you sign out. It is HttpOnly, so scripts on the page cannot read it.</li>
          <li><strong>Browser ID</strong> (stored in your browser's local storage): a random code used only so we do not count the same person's views several times.</li>
        </ul>
        <p>We do not use advertising or third-party analytics cookies.</p>
      </Section>

      <Section title="6. How long we keep it">
        <table>
          <thead><tr><th>Data</th><th>Kept</th></tr></thead>
          <tbody>
            <tr><td>Account, profile, seller listings, photos, WhatsApp number</td><td>Until you delete your account</td></tr>
            <tr><td>Sign-in sessions</td><td>30 days, or until you sign out</td></tr>
            <tr><td>View, tap and chat records</td><td>12 months, then deleted automatically</td></tr>
            <tr><td>Rate-limit records (IP address, email typed at sign-in)</td><td>A few hours; cleared by routine clean-up soon after</td></tr>
            <tr><td>Listing-fee billing status</td><td>Until you delete your account</td></tr>
          </tbody>
        </table>
        <p>When you delete your account, we remove your account, listings, photos, WhatsApp number, sessions and billing record straight away and cancel any listing-fee subscription. Records of taps and chats you made on other sellers' listings stay, but are no longer linked to you. Copies may remain in our database provider's backups for a limited time (up to 30 days). Paystack keeps its own payment records as the law requires.</p>
      </Section>

      <Section title="7. Your rights">
        <p>Under the NDPA you can ask us to:</p>
        <ul>
          <li><strong>Access and receive a copy</strong> of your data: use "Download my data" on your <Link to="/account">account page</Link>.</li>
          <li><strong>Correct</strong> your data: edit your profile from the account page (sellers change their WhatsApp number in the seller dashboard).</li>
          <li><strong>Delete</strong> your data: use "Delete my account" on the account page.</li>
          <li><strong>Withdraw consent</strong>, <strong>restrict</strong> or <strong>object</strong> to certain processing: email us at {SITE.contactEmail}.</li>
        </ul>
        <p>We aim to reply within 30 days. If you are unhappy with how we handle your data, you can complain to the Nigeria Data Protection Commission (NDPC).</p>
      </Section>

      <Section title="8. Security">
        <p>The site runs over HTTPS. Passwords are hashed, sign-in cookies cannot be read by scripts, seller numbers are kept out of public data, and we limit sign-in attempts and sign-ups. No online service is perfectly secure. If a breach affects your data, we will tell you and the NDPC as the law requires.</p>
      </Section>

      <Section title="9. Children">
        <p>{SITE.name} is for people aged 18 and over. We do not knowingly collect data from children. If you think a child has made an account, email us and we will delete it.</p>
      </Section>

      <Section title="10. Changes to this policy">
        <p>If we change this policy in a way that matters, we will update the date above and tell you on the site. Using {SITE.name} after that means you accept the updated policy.</p>
      </Section>

      <Section title="11. Contact us">
        <p>
          {SITE.legalName}<br />
          {SITE.address}<br />
          Email: {SITE.contactEmail}
        </p>
      </Section>
    </LegalLayout>
  );
}
