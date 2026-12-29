
export function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-slate-50 px-6 py-12">
      <div className="mx-auto max-w-4xl rounded-xl bg-white p-8 shadow-sm">
        <h1 className="mb-2 text-3xl font-bold text-slate-900">
          Privacy Policy
        </h1>

        <p className="mb-8 text-sm text-slate-500">
          MarketingAI Dashboard | Last updated: December 29, 2026
        </p>

        <div className="space-y-6 text-slate-700">
          <section>
            <h2 className="mb-2 text-xl font-semibold">
              1. Introduction
            </h2>
            <p>
              MarketingAI Dashboard helps businesses monitor and analyze
              their marketing performance by connecting supported services
              such as Google Ads, Google Analytics, Google Tag Manager,
              Google Merchant Center, Meta Ads and Shopify.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-semibold">
              2. Information We Collect
            </h2>
            <p>Depending on the services you connect, we may collect:</p>
            <ul className="ml-6 list-disc space-y-1">
              <li>Name and email address for account identification.</li>
              <li>Google account profile information you authorize us to access.</li>
              <li>Google Ads campaign and performance information.</li>
              <li>Google Analytics traffic, user and session information.</li>
              <li>Google Tag Manager container and tag information.</li>
              <li>Google Merchant Center product listing information.</li>
              <li>Marketing and store data from other services you connect.</li>
              <li>Technical information needed to operate and secure the service.</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-semibold">
              3. How We Use Information
            </h2>
            <p>We use authorized information to:</p>
            <ul className="ml-6 list-disc space-y-1">
              <li>Display marketing dashboards and reports.</li>
              <li>Analyze advertising and website performance.</li>
              <li>Generate insights and recommendations.</li>
              <li>Monitor connected campaigns and product information.</li>
              <li>Maintain account security and provide customer support.</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-semibold">
              4. Google User Data
            </h2>
            <p>
              Google data is accessed only after users grant permission.
              We use it to provide the features requested by the user.
              We do not sell Google user data or use it for advertising
              unrelated to the requested service.
            </p>
            <p className="mt-2">
              Our use and transfer of information received from Google APIs
              complies with the Google API Services User Data Policy,
              including its Limited Use requirements.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-semibold">
              5. Data Storage and Security
            </h2>
            <p>
              MarketingAI Dashboard uses MongoDB Atlas to store application
              data, including user account information and connected
              integration data. Our application is hosted on Hostinger.
              We use reasonable technical and organizational security
              measures to protect stored information against unauthorized
              access, alteration, disclosure or destruction.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-semibold">
              6. Sharing of Information
            </h2>
            <p>
              We do not sell personal information. Information may be
              processed by service providers that help operate our
              application, or disclosed when required by law.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-semibold">
              7. Data Retention and Deletion
            </h2>
            <p>
              We retain personal information and connected service data
              for as long as necessary to provide our services, maintain
              user accounts, meet legal obligations and resolve disputes.
              Users may request deletion of their account and associated
              personal data by emailing realdhanda11@gmail.com.
              We will process verified deletion requests and delete the
              applicable data, subject to legal retention requirements.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-semibold">
              8. Your Choices
            </h2>
            <p>
              You can disconnect supported integrations or revoke Google
              access through your Google Account permissions settings.
              To request access to, correction of, or deletion of your
              personal information, contact realdhanda11@gmail.com.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-semibold">
              9. Contact Us
            </h2>
            <p>
              For privacy questions or data deletion requests, contact:
              <br />
              Email:{' '}
              <a
                href="mailto:realdhanda11@gmail.com"
                className="text-teal-600 hover:underline"
              >
                realdhanda11@gmail.com
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
