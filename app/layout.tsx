import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import QueryProvider from "@/shared/providers/QueryProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Pepcut - All-in-One Business Management Platform | ERP, CRM, E-commerce & Website Builder",
  description:
    "Pepcut is a powerful SaaS business management platform combining ERP, CRM, e-commerce, website builder, and content management in one unified solution. Manage your entire business from a single platform. Perfect for growing businesses.",
  keywords: [
    // Pepcut Brand & Core
    "Pepcut", "Pepcut Platform", "Pepcut Business Suite", "Pepcut ERP",
  ],
  authors: [{ name: "Pepcut", url: "https://pepcut.com" }],
  creator: "Pepcut",
  publisher: "Pepcut",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL("https://pepcut.com"),
  openGraph: {
    title: "Pepcut",
    description:
      "Start a Free Trial Now - Complete business management solution combining ERP, CRM, e-commerce, and website builder in one unified platform.",
    url: "https://pepcut.com",
    siteName: "Pepcut",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/favicon.ico",
        width: 48,
        height: 48,
        alt: "Pepcut - All-in-One Business Management Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@pepcut",
    creator: "@pepcut",
    title: "Pepcut",
    description:
      "All-in-one SaaS platform for business management. ERP, CRM, e-commerce & website builder combined in one powerful solution for growing businesses.",
    images: [
      {
        url: "/favicon.ico",
        alt: "Pepcut Business Management Platform",
      },
    ],
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: "https://pepcut.com",
  },
  verification: {
    google: "your-google-verification-code",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        {/* 🟢 Favicon & Mobile Theme Color */}
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#000000" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />

        {/* 🟢 Improved JSON-LD Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: "Pepcut",
              alternateName: ["Pepcut Platform", "Pepcut Business Suite", "Pepcut ERP"],
              applicationCategory: "BusinessApplication",
              applicationSubCategory: "ERP Software",
              operatingSystem: "Web Browser, Cloud",
              url: "https://pepcut.com",
              logo: "https://pepcut.com/favicon.ico",
              description:
                "Pepcut is an all-in-one business management platform that combines ERP, CRM, e-commerce, and website builder capabilities. Designed to help businesses manage operations, sales, inventory, websites, and customer relationships from a single unified platform.",
              softwareVersion: "1.0",
              offers: {
                "@type": "Offer",
                price: "0",
                priceCurrency: "USD",
                availability: "https://schema.org/InStock",
                description: "Free trial available"
              },
              featureList: [
                "ERP - Enterprise Resource Planning",
                "CRM - Customer Relationship Management",
                "E-commerce & Online Store Builder",
                "Website Builder & CMS",
                "Inventory Management",
                "Accounting & Invoicing",
                "Project Management",
                "Sales & Marketing Automation",
                "HR & Payroll Management",
                "Warehouse Management",
                "Point of Sale (POS)",
                "Multi-channel Sales",
                "Drag & Drop Website Editor",
                "Payment Gateway Integration",
                "Reporting & Analytics",
              ],
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: "4.8",
                reviewCount: "342",
                bestRating: "5",
                worstRating: "1",
              },
              creator: {
                "@type": "Organization",
                name: "Pepcut",
                url: "https://pepcut.com",
                sameAs: [
                  "https://twitter.com/pepcut",
                  "https://linkedin.com/company/pepcut",
                  "https://github.com/pepcut",
                  "https://facebook.com/pepcut",
                ],
              },
              about: [
                {
                  "@type": "Thing",
                  name: "Business Management Software",
                  sameAs: "https://en.wikipedia.org/wiki/Business_software"
                },
                {
                  "@type": "Thing",
                  name: "Enterprise Resource Planning",
                  sameAs: "https://en.wikipedia.org/wiki/Enterprise_resource_planning"
                },
                {
                  "@type": "Thing",
                  name: "E-commerce Platform",
                  sameAs: "https://en.wikipedia.org/wiki/E-commerce"
                },
                {
                  "@type": "Thing",
                  name: "Content Management System",
                  sameAs: "https://en.wikipedia.org/wiki/Content_management_system"
                }
              ],
              mainEntityOfPage: {
                "@type": "WebSite",
                name: "Pepcut",
                alternateName: "Pepcut Business Platform",
                url: "https://pepcut.com",
                description:
                  "All-in-one business management platform - ERP, CRM, e-commerce & website builder. Manage your entire business from one unified platform.",
                potentialAction: {
                  "@type": "SearchAction",
                  target: {
                    "@type": "EntryPoint",
                    urlTemplate: "https://pepcut.com/search?q={search_term_string}",
                  },
                  "query-input": "required name=search_term_string",
                },
              },
            }),
          }}
        />

        {/* Google Tag Manager */}
        <Script id="google-tag-manager" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','GTM-TSK4ZB4L');`}
        </Script>
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {/* Google Tag Manager (noscript) */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-TSK4ZB4L"
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          ></iframe>
        </noscript>
        <QueryProvider>
          {children}
        </QueryProvider>
      </body>
    </html>
  );
}