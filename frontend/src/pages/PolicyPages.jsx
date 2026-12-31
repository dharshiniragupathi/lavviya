import { Link } from 'react-router-dom';
import { BRAND_NAME } from '../utils/constants';

const PolicyLayout = ({ title, lastUpdated, children }) => (
  <div className="bg-warm-ivory min-h-screen">
    <div className="border-b border-soft-sand">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12">
        <Link to="/" className="text-xs text-muted-mocha hover:text-deep-chocolate transition-colors">
          ← Back to {BRAND_NAME}
        </Link>
        <h1 className="font-display text-3xl sm:text-4xl text-deep-chocolate mt-4">{title}</h1>
        {lastUpdated && (
          <p className="text-xs text-muted-mocha mt-2">Last updated: {lastUpdated}</p>
        )}
      </div>
    </div>
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="prose prose-sm max-w-none text-warm-charcoal space-y-6">
        {children}
      </div>
    </div>
  </div>
);

const Section = ({ title, children }) => (
  <div>
    <h2 className="font-display text-xl text-deep-chocolate mb-3">{title}</h2>
    <div className="text-sm leading-loose text-warm-charcoal/80">{children}</div>
  </div>
);

export const PrivacyPolicyPage = () => (
  <PolicyLayout title="Privacy Policy" lastUpdated="November 2026">
    <Section title="Information We Collect">
      We collect information you provide when creating an account, placing orders, or contacting us.
      This includes your name, email, phone, and delivery addresses. We do not store payment card details.
    </Section>
    <Section title="How We Use Your Information">
      Your information is used to process orders, send order confirmations, provide customer support,
      and improve our services. We do not sell or share your data with third parties for marketing.
    </Section>
    <Section title="Cookies">
      We use essential cookies to maintain your session and cart. No third-party tracking cookies are used.
    </Section>
    <Section title="Contact">
      For privacy queries, contact us at laaviya.in@gmail.com.
    </Section>
  </PolicyLayout>
);

export const TermsPage = () => (
  <PolicyLayout title="Terms & Conditions" lastUpdated="November 2026">
    <Section title="Use of Website">
      By using the {BRAND_NAME} website, you agree to these terms. The website and its contents are
      for personal, non-commercial use only.
    </Section>
    <Section title="Products & Pricing">
      All prices are in Indian Rupees (INR) and include applicable taxes. We reserve the right to
      modify prices without prior notice.
    </Section>
    <Section title="Intellectual Property">
      All content on this website, including images and text, is the property of {BRAND_NAME}.
      Unauthorized use is prohibited.
    </Section>
    <Section title="Governing Law">
      These terms are governed by the laws of India and jurisdiction of Bengaluru courts.
    </Section>
  </PolicyLayout>
);

export const ReturnsPage = () => (
  <PolicyLayout title="Returns & Exchanges" lastUpdated="November 2026">
    <Section title="Return Window">
      We offer a 15-day return window from the date of delivery for all eligible products.
      Items must be unworn, unwashed, and in original packaging with tags intact.
    </Section>
    <Section title="How to Initiate a Return">
      Email us at laaviya.in@gmail.com with your order number and reason for return.
      We'll arrange a free doorstep pickup within 2 business days.
    </Section>
    <Section title="Refund Timeline">
      Refunds are processed within 5–7 business days after we receive and inspect the returned item.
    </Section>
    <Section title="Non-Returnable Items">
      Items purchased during sale events, custom orders, and innerwear are not eligible for return.
    </Section>
  </PolicyLayout>
);
