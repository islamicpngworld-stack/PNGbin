import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail } from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext.tsx';
import { SeoHead } from '../components/SeoHead.tsx';

export const AboutPage: React.FC = () => (
  <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
    <SeoHead
      title="About Us – PNGbin.com"
      description="Learn about PNGbin.com, our editorial standards, lossless transparent PNG quality pipeline, and mission serving over 1 million downloads."
      canonicalPath="/about"
      ogType="article"
      jsonLd={{
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        name: 'About PNGbin.com',
        url: typeof window !== 'undefined' ? `${window.location.origin}/about` : 'https://pngbin.com/about',
      }}
    />

    <header className="space-y-3 border-b border-slate-200 pb-6">
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
        About PNGbin.com
      </h1>
      <p className="text-base text-slate-600 leading-relaxed">
        Free Transparent PNG Images for Everyone — built for designers, educators, publishers, and digital creators worldwide.
      </p>
    </header>

    <section className="space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed">
      <h2 className="font-display text-xl font-semibold text-slate-900">
        Our Mission &amp; Quality Commitment
      </h2>
      <p>
        PNGbin.com was founded with a straightforward goal: to make genuinely clean, high-resolution transparent PNG graphics accessible without paywalls, forced account registrations, or misleading fake-checkerboard downloads. Having served over <strong>1,000,000+ downloads</strong> across creative studios, classrooms, and marketing teams, we maintain strict standards for every file published in our catalog.
      </p>
      <p>
        Unlike platforms that re-compress transparent images into opaque formats or distort aspect ratios, PNGbin preserves every original PNG file exactly as curated. Visitors can inspect alpha edges against checkerboard, light, and dark backgrounds before downloading the lossless original file in one click.
      </p>
    </section>

    <section className="grid grid-cols-1 sm:grid-cols-3 gap-6">
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
        <h3 className="font-display font-semibold text-slate-900 mb-1.5">100% Lossless PNGs</h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          Fast WebP thumbnails power instant search and category browsing, while downloads always deliver the unmodified original PNG asset.
        </p>
      </div>
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
        <h3 className="font-display font-semibold text-slate-900 mb-1.5">20+ Curated Categories</h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          From Islamic architecture and floral illustrations to 3D shapes, technology mockups, and business icons, every asset is indexed by topic and tags.
        </p>
      </div>
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
        <h3 className="font-display font-semibold text-slate-900 mb-1.5">1M+ Total Downloads</h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          Trusted globally by creators who value speed, reliable transparency, and clear usage policies.
        </p>
      </div>
    </section>

    <section className="space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed">
      <h2 className="font-display text-xl font-semibold text-slate-900">
        Editorial Review &amp; Copyright Respect
      </h2>
      <p>
        Every graphic on PNGbin.com is reviewed by our editorial team for visual clarity, accurate metadata, and proper categorization. We respect creators&rsquo; intellectual property rights and maintain a transparent{' '}
        <Link to="/dmca" className="text-blue-600 hover:underline font-medium">
          DMCA Policy
        </Link>{' '}
        to address copyright inquiries promptly.
      </p>
      <p>
        Have questions, partnership inquiries, or asset feedback? Visit our{' '}
        <Link to="/contact" className="text-blue-600 hover:underline font-medium">
          Contact Us
        </Link>{' '}
        page to reach the PNGbin team directly.
      </p>
    </section>
  </article>
);

export const ContactPage: React.FC = () => {
  const { submitContactMessage, siteConfig } = useCatalog();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim() || !subject.trim() || message.trim().length < 5) {
      setError('Please complete all fields (message must be at least 5 characters).');
      return;
    }
    setSubmitting(true);
    try {
      await submitContactMessage({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      setError('Unable to send your message right now. Please try again later.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <SeoHead
        title="Contact Us – PNGbin.com"
        description="Contact PNGbin.com for transparent PNG support, DMCA copyright notices, asset requests, or partnership inquiries."
        canonicalPath="/contact"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'ContactPage',
          name: 'Contact PNGbin.com',
          url: typeof window !== 'undefined' ? `${window.location.origin}/contact` : 'https://pngbin.com/contact',
        }}
      />

      <header className="space-y-3 border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl font-bold text-slate-900">Contact Us</h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          We welcome feedback, technical support questions, asset requests, and copyright inquiries. Reach our editorial team using the form below or write directly to{' '}
          <span className="font-medium text-slate-900">{siteConfig.contactEmail}</span>.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600">
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
          <h2 className="font-display font-semibold text-slate-900 text-sm mb-1">
            General &amp; Support Inquiries
          </h2>
          <p className="leading-relaxed">
            Questions about downloading PNG files, browser compatibility, or category suggestions are typically answered within 24–48 business hours.
          </p>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
          <h2 className="font-display font-semibold text-slate-900 text-sm mb-1">
            DMCA &amp; Copyright Notices
          </h2>
          <p className="leading-relaxed">
            To request removal of copyrighted material, include the exact PNG detail URL and ownership verification per our{' '}
            <Link to="/dmca" className="text-blue-600 hover:underline">
              DMCA Policy
            </Link>.
          </p>
        </div>
      </div>

      {sent ? (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-semibold text-emerald-900 text-sm">Message received</h2>
            <p className="text-xs text-emerald-700 mt-1">
              Thank you for contacting PNGbin.com. Our team will review your inquiry shortly.
            </p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="mt-3 text-xs font-semibold text-emerald-800 underline cursor-pointer"
            >
              Send another message
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          {error && (
            <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Subject</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Message</label>
            <textarea
              rows={5}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50 cursor-pointer"
          >
            <Mail className="w-4 h-4" />
            {submitting ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      )}
    </div>
  );
};

interface LegalSection {
  heading: string;
  paragraphs: string[];
}

export const LegalPage: React.FC<{
  type: 'privacy' | 'terms' | 'dmca' | 'disclaimer';
}> = ({ type }) => {
  const { siteConfig } = useCatalog();

  const docs: Record<
    'privacy' | 'terms' | 'dmca' | 'disclaimer',
    { title: string; path: string; seoDesc: string; intro: string; sections: LegalSection[] }
  > = {
    privacy: {
      title: 'Privacy Policy',
      path: '/privacy-policy',
      seoDesc:
        'Read the PNGbin.com Privacy Policy covering log files, Google AdSense cookies, GDPR/CCPA rights, and visitor privacy protection.',
      intro:
        'At PNGbin.com, accessible from https://pngbin.com, one of our top priorities is the privacy of our visitors. This Privacy Policy document outlines the types of information that are collected and recorded by PNGbin.com and how we use it.',
      sections: [
        {
          heading: '1. Information We Collect',
          paragraphs: [
            'Visitors can browse, search, preview, and download transparent PNG images on PNGbin.com without creating an account or providing personally identifiable information.',
            'If you contact us directly through our Contact Us form, we receive the name, email address, subject, and message contents you choose to submit solely for responding to your inquiry.',
          ],
        },
        {
          heading: '2. Log Files & Analytics',
          paragraphs: [
            'PNGbin.com follows standard web server practices of using log files and aggregate analytics (such as Google Analytics 4 when enabled). Information collected may include internet protocol (IP) addresses, browser type, Internet Service Provider (ISP), date and time stamp, referring/exit pages, and aggregate download counts.',
            'These statistics are not linked to personally identifiable profiles and are used exclusively to analyze trends, administer the website, prevent automated abuse, and improve asset discoverability.',
          ],
        },
        {
          heading: '3. Cookies, Google AdSense & DoubleClick DART Cookie',
          paragraphs: [
            'Like many modern websites, PNGbin.com may use cookies to store visitor preferences and optimize page performance.',
            'Google is a third-party vendor on our site. Google uses cookies, known as DART cookies, to serve ads to our site visitors based upon their visit to PNGbin.com and other websites on the internet.',
            'Visitors may choose to decline the use of DART cookies by visiting the Google Ad and Content Network Privacy Policy at https://policies.google.com/technologies/ads or managing ad personalization at https://adssettings.google.com.',
          ],
        },
        {
          heading: '4. Third-Party Advertising Partners',
          paragraphs: [
            'Third-party ad servers or ad networks may use technologies like cookies, JavaScript, or Web Beacons in their respective advertisements and links that appear on PNGbin.com. They automatically receive your IP address when this occurs to measure campaign effectiveness and personalize ad content.',
            'PNGbin.com has no access to or control over cookies that are used by third-party advertisers. You should consult the respective privacy policies of these third-party ad servers for detailed practices and opt-out instructions.',
          ],
        },
        {
          heading: '5. GDPR & CCPA Privacy Rights',
          paragraphs: [
            'Depending on your jurisdiction (including the European Economic Area under GDPR and California under CCPA), you have the right to request access to personal data you have submitted via our contact form, request correction or deletion of that data, and opt out of personalized advertising cookies.',
            `To exercise any data protection right, please reach out via our Contact Us page or email ${siteConfig.contactEmail}.`,
          ],
        },
        {
          heading: '6. Children’s Information',
          paragraphs: [
            'PNGbin.com does not knowingly collect any Personal Identifiable Information from children under the age of 13. If you believe that a child provided personal information on our website, please contact us immediately and we will promptly remove such records.',
          ],
        },
      ],
    },
    terms: {
      title: 'Terms and Conditions',
      path: '/terms',
      seoDesc:
        'Review the PNGbin.com Terms and Conditions covering free transparent PNG usage permissions, prohibited scraping, and intellectual property.',
      intro:
        'Welcome to PNGbin.com. By accessing or downloading files from this website, you agree to comply with and be bound by the following Terms and Conditions.',
      sections: [
        {
          heading: '1. License & Permitted Use',
          paragraphs: [
            'Transparent PNG images published on PNGbin.com are made available free of charge for personal, educational, and creative design projects such as presentations, social graphics, editorial layouts, and web mockups.',
            'Attribution to PNGbin.com is appreciated whenever practical, though not strictly required for standard creative compositions.',
          ],
        },
        {
          heading: '2. Prohibited Activities',
          paragraphs: [
            'You may not use automated bots, scrapers, or bulk downloaders to mirror PNGbin.com or harvest our catalog at scale.',
            'You may not redistribute, repackage, or sell unmodified PNG files downloaded from PNGbin.com as standalone stock graphics on competing image marketplaces or clip-art bundles.',
          ],
        },
        {
          heading: '3. Intellectual Property & Third-Party Rights',
          paragraphs: [
            'All website branding, layout architecture, code, and original editorial descriptions belong to PNGbin.com. Certain graphics may depict concepts or designs subject to third-party trademarks or regional restrictions; users remain responsible for verifying clearance when deploying assets in commercial products or merchandise.',
          ],
        },
        {
          heading: '4. Service Availability & Limitation of Liability',
          paragraphs: [
            'PNGbin.com provides all files and services on an "as is" and "as available" basis without warranties of uninterrupted uptime or fitness for a particular purpose. In no event shall PNGbin.com be liable for indirect, incidental, or consequential damages arising from use of the website or downloaded files.',
          ],
        },
        {
          heading: '5. Updates to These Terms',
          paragraphs: [
            'We reserve the right to revise these Terms and Conditions at any time without prior notice. Continued use of PNGbin.com after updates constitutes acceptance of the revised terms.',
          ],
        },
      ],
    },
    dmca: {
      title: 'DMCA Policy',
      path: '/dmca',
      seoDesc:
        'View the PNGbin.com DMCA Policy and copyright infringement takedown submission instructions under 17 U.S.C. § 512.',
      intro:
        'PNGbin.com respects the intellectual property rights of creators, photographers, illustrators, and brands worldwide, and complies fully with the Digital Millennium Copyright Act (17 U.S.C. § 512).',
      sections: [
        {
          heading: '1. Filing a Copyright Infringement Notice',
          paragraphs: [
            'If you believe that any transparent PNG image or content hosted on PNGbin.com infringes upon a copyright that you own or represent, please send a written DMCA takedown notice containing the following details:',
            '• Identification of the copyrighted work claimed to have been infringed.\n• The exact URL(s) on PNGbin.com where the allegedly infringing material is located.\n• Your full legal name, organization (if applicable), mailing address, telephone number, and email address.\n• A statement that you have a good-faith belief that the disputed use is not authorized by the copyright owner, its agent, or the law.\n• A statement, made under penalty of perjury, that the information in your notice is accurate and that you are the copyright owner or authorized to act on the owner’s behalf.\n• Your physical or electronic signature.',
          ],
        },
        {
          heading: '2. Where to Send Notices',
          paragraphs: [
            `Submit DMCA notices directly through our Contact Us page or via email at ${siteConfig.contactEmail} with the subject line "DMCA Takedown Request". Valid requests are reviewed and acted upon expeditiously.`,
          ],
        },
        {
          heading: '3. Counter-Notification & Repeat Policy',
          paragraphs: [
            'Upon receiving a valid notice, PNGbin.com will remove or disable access to the identified material. PNGbin maintains a policy of terminating access for repeat infringers where applicable.',
          ],
        },
      ],
    },
    disclaimer: {
      title: 'Disclaimer',
      path: '/disclaimer',
      seoDesc:
        'Read the PNGbin.com Disclaimer covering transparent PNG usage suitability, third-party advertising networks, and trademark depictions.',
      intro:
        'All information, graphics, and transparent PNG assets provided on PNGbin.com are published in good faith for general creative, educational, and informational purposes.',
      sections: [
        {
          heading: '1. Accuracy & Suitability',
          paragraphs: [
            'While we strive to keep image metadata, dimensions, and category classifications accurate, PNGbin.com makes no warranties regarding completeness, reliability, or fitness for any specific legal or commercial purpose. Any action you take upon the files downloaded from this website is strictly at your own discretion.',
          ],
        },
        {
          heading: '2. Advertising & External Links',
          paragraphs: [
            'PNGbin.com may display advertisements served by third-party networks such as Google AdSense and may link to external resources. We do not endorse or assume responsibility for the content, privacy policies, or practices of any third-party advertiser or external site.',
          ],
        },
        {
          heading: '3. Trademarks & Brand Depictions',
          paragraphs: [
            'Any product names, logos, or brand identifiers referenced in descriptions remain the property of their respective owners. Use of such assets in editorial or commercial contexts requires appropriate authorization from the rights holder where applicable.',
          ],
        },
      ],
    },
  };

  const doc = docs[type];

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <SeoHead
        title={`${doc.title} – PNGbin.com`}
        description={doc.seoDesc}
        canonicalPath={doc.path}
        ogType="article"
      />

      <header className="space-y-3 border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
          {doc.title}
        </h1>
        <p className="text-xs text-slate-500">Last updated: December 2026 · PNGbin.com</p>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed pt-1">{doc.intro}</p>
      </header>

      <div className="space-y-7">
        {doc.sections.map((sec) => (
          <section key={sec.heading} className="space-y-2.5">
            <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900">
              {sec.heading}
            </h2>
            {sec.paragraphs.map((p, idx) => (
              <p
                key={idx}
                className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line"
              >
                {p}
              </p>
            ))}
          </section>
        ))}
      </div>

      <footer className="pt-6 border-t border-slate-200 text-xs text-slate-500 flex flex-wrap items-center gap-4">
        <Link to="/about" className="hover:text-blue-600">About Us</Link>
        <span>·</span>
        <Link to="/contact" className="hover:text-blue-600">Contact Us</Link>
        <span>·</span>
        <Link to="/privacy-policy" className="hover:text-blue-600">Privacy Policy</Link>
        <span>·</span>
        <Link to="/terms" className="hover:text-blue-600">Terms &amp; Conditions</Link>
        <span>·</span>
        <Link to="/dmca" className="hover:text-blue-600">DMCA Policy</Link>
        <span>·</span>
        <Link to="/disclaimer" className="hover:text-blue-600">Disclaimer</Link>
      </footer>
    </article>
  );
};
