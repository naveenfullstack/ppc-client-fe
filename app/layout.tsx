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
    "pepcut",
    "pepcut platform",
    "pepcut saas",
    "pepcut business tools",
    "pepcut software",
    "pepcut app",
    "pepcut erp",
    "pepcut crm",
    "pepcut ecommerce",
    "pepcut website builder",

    // All-in-One Business Platform
    "all-in-one business platform",
    "all in one business software",
    "unified business platform",
    "complete business solution",
    "integrated business platform",
    "business management platform",
    "business operations platform",
    "business suite software",
    "business tools platform",
    "comprehensive business software",

    // Odoo Alternatives & Competitors
    "odoo alternative",
    "odoo competitor",
    "better than odoo",
    "odoo vs pepcut",
    "odoo replacement",
    "like odoo",
    "similar to odoo",
    "odoo alternative open source",
    "best odoo alternative",
    "odoo alternative free",
    "odoo alternative cloud",
    "odoo erp alternative",

    // Shopify Alternatives
    "shopify alternative",
    "shopify competitor",
    "shopify vs pepcut",
    "better than shopify",
    "shopify replacement",
    "ecommerce platform alternative",
    "shopify alternative with more features",
    "all-in-one shopify alternative",
    "shopify alternative for businesses",

    // WordPress Alternatives
    "wordpress alternative",
    "wordpress competitor",
    "better than wordpress",
    "wordpress replacement",
    "cms alternative",
    "wordpress vs pepcut",
    "business wordpress alternative",
    "enterprise wordpress alternative",

    // Webflow Alternatives
    "webflow alternative",
    "webflow competitor",
    "webflow vs pepcut",
    "better than webflow",
    "webflow replacement",
    "website builder alternative",
    "no-code website builder",
    "visual website builder",

    // ERP Systems
    "erp system",
    "erp software",
    "cloud erp",
    "small business erp",
    "enterprise resource planning",
    "erp solution",
    "best erp software",
    "affordable erp",
    "erp for small business",
    "cloud based erp",
    "saas erp",
    "online erp",
    "erp platform",
    "modular erp",
    "flexible erp system",

    // CRM Systems
    "crm software",
    "crm system",
    "customer relationship management",
    "crm platform",
    "sales crm",
    "cloud crm",
    "small business crm",
    "crm solution",
    "best crm software",
    "crm for businesses",

    // E-commerce Platforms
    "ecommerce platform",
    "online store builder",
    "ecommerce software",
    "ecommerce solution",
    "shopping cart software",
    "online store platform",
    "ecommerce website builder",
    "sell online platform",
    "multi-channel ecommerce",
    "headless ecommerce",
    "b2b ecommerce platform",
    "b2c ecommerce platform",

    // Website & Content Management
    "website builder",
    "cms platform",
    "content management system",
    "website builder for business",
    "drag and drop website builder",
    "no code website builder",
    "visual website editor",
    "website creation platform",
    "business website builder",
    "professional website builder",

    // Business Management
    "business management software",
    "business management system",
    "business management tools",
    "business operations software",
    "business automation software",
    "business process management",
    "workflow management software",
    "small business software",
    "enterprise business software",

    // SaaS & Cloud Solutions
    "saas platform",
    "saas business tools",
    "cloud business software",
    "cloud based business platform",
    "saas erp crm",
    "cloud management software",
    "multi-tenant saas",
    "white label saas",

    // Project & Task Management
    "project management software",
    "task management platform",
    "team collaboration tools",
    "project tracking software",
    "work management platform",

    // Accounting & Finance
    "accounting software",
    "invoicing software",
    "financial management software",
    "billing software",
    "expense tracking",
    "bookkeeping software",

    // Inventory & Warehouse
    "inventory management software",
    "warehouse management system",
    "stock management software",
    "inventory tracking",
    "supply chain software",

    // Marketing & Sales
    "marketing automation",
    "sales automation",
    "email marketing platform",
    "marketing crm",
    "lead management software",

    // HR & Employee Management
    "hr management software",
    "employee management system",
    "payroll software",
    "time tracking software",
    "attendance management",

    // Industry Solutions
    "retail management software",
    "restaurant management software",
    "manufacturing erp",
    "distribution management software",
    "service business software",
    "wholesale management software",

    // Integration & Features
    "integrated business software",
    "business software integration",
    "all-in-one solution",
    "unified platform",
    "centralized business management",
    "multi-app business platform",

    // Comparison Keywords
    "odoo shopify wordpress alternative",
    "erp with ecommerce",
    "crm with website builder",
    "business suite like odoo",
    "all-in-one like odoo",
    "complete business platform",

    // Use Cases
    "manage entire business",
    "run business online",
    "business in one platform",
    "unified business dashboard",
    "central business hub",

    // Target Audience
    "small business platform",
    "medium business software",
    "enterprise business platform",
    "startup business tools",
    "growing business software",
    "scalable business platform",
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
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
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