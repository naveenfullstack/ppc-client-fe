"use client";

import { useState } from "react";
import { IoMdAdd } from "react-icons/io";
import CountrySelector from "@/shared/components/CountrySelector";
import { apiClient, API_ENDPOINTS } from "@/shared/config/api";

const benefits = [
  {
    title:
      "Route end users to your site reliably with globally-dispersed Domain Name System",
    description:
      "Join thousands of businesses that trust Pepcut Finance for their bookkeeping needs.",
  },
  {
    title: "Secure financial data with enterprise-grade protection",
    description:
      "Keep your accounting records safe with advanced encryption and access controls.",
  },
  {
    title: "Scale bookkeeping operations as your business grows",
    description:
      "Automate recurring tasks and gain insights with powerful reporting tools.",
  },
];

interface GetStartedProps {
  workspaceId: string;
  onStarted: (startingBalance: number, businessCurrency: string) => void;
}

export default function BookKeepingStartPage({
  workspaceId,
  onStarted,
}: GetStartedProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [balance, setBalance] = useState("");
  const [selectedCountry, setSelectedCountry] = useState("US");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formatNumber = (value: string) => {
    const digits = value.replace(/[^0-9]/g, "");
    return digits ? Number(digits).toLocaleString("en-US") : "";
  };

  const handleOpenModal = () => setShowModal(true);
  const handleCloseModal = () => setShowModal(false);
  const handleSubmit = async () => {
    setError(null);
    const parsedBalance = Number(balance.replace(/,/g, ""));

    if (!workspaceId) {
      setError(
        "Workspace not selected. Please choose a workspace and try again.",
      );
      return;
    }

    if (Number.isNaN(parsedBalance) || parsedBalance < 0) {
      setError("Please enter a valid starting balance.");
      return;
    }

    if (!selectedCountry) {
      setError("Please select your country.");
      return;
    }

    setIsSaving(true);

    try {
      await apiClient.post(API_ENDPOINTS.START, {
        workspaceId,
        startingBalance: parsedBalance,
        currency: selectedCountry,
      });

      onStarted(parsedBalance, selectedCountry);
      setShowModal(false);
    } catch (err) {
      console.error("Finance start request failed", err);
      setError(
        "Unable to start finance bookkeeping. Please try again or contact support.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <div className="p-4 pt-10 w-full bg-linear-to-b from-[#FFE2FA] to-transparent min-h-[350px]">
        <div className="w-[100%] mx-auto max-w-[1200px] space-y-8 ">
          <h1 className="text-4xl/[48px] font-medium mb-4 max-w-[550px] capitalize">
            Pepcut Finance - Book Keeping & all business financial needs
          </h1>
          <p className="text-lg font-medium max-w-[800px] text-gray-700">
            Streamline your financial management with Pepcut Finance. Our
            comprehensive bookkeeping solution is designed to simplify your
            business finances.
          </p>
          <button
            type="button"
            onClick={handleOpenModal}
            className="px-20 py-2.5 bg-blue-600 font-medium hover:cursor-pointer duration-300 text-white rounded-full hover:bg-blue-700 transition-colors"
          >
            Get Started
          </button>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded bg-white p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold text-gray-900">
                  Start Pepcut Finance
                </h2>
                <p className="mt-2 text-sm text-gray-500">
                  Add your opening balance and select your company country to
                  get started.
                </p>
              </div>
            </div>

            <div className="mt-3 space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Starting balance
                </label>
                <input
                  type="text"
                  value={balance}
                  onChange={(e) => setBalance(formatNumber(e.target.value))}
                  placeholder="Enter starting balance"
                  className="w-full rounded border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Company country
                </label>
                <CountrySelector
                  value={selectedCountry}
                  onChange={(country) => setSelectedCountry(country.code)}
                  placeholder="Search country"
                />
              </div>

              {error && <p className="text-sm text-red-600">{error}</p>}
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={isSaving}
                  className="rounded border border-gray-300 px-5 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSaving}
                  className="rounded bg-blue-600 px-5 py-1.5 text-sm font-medium text-white hover:bg-blue-700 transition disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSaving ? "Saving..." : "Continue"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="w-[100%] mx-auto max-w-[1200px] space-y-8 mt-10">
        <div className="w-full flex items-start justify-between">
          <div className="w-1/2 pr-4">
            <h2 className="text-3xl font-medium mb-4">Benefits</h2>
          </div>
          <div className="w-1/2 pl-4 space-y-4">
            {benefits.map((benefit, index) => {
              const isOpen = index === openIndex;
              const isLast = index === benefits.length - 1;
              return (
                <div
                  key={benefit.title}
                  className={`overflow-hidden ${isLast ? "border-none" : "border-b border-gray-300"}`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className="w-full text-left px-0 py-4 flex items-center justify-between gap-2 hover:cursor-pointer duration-300"
                  >
                    <span className="text-lg font-medium">{benefit.title}</span>
                    <IoMdAdd
                      className={`text-2xl shrink-0 transition-transform duration-300 ${
                        isOpen ? "rotate-45" : "rotate-0"
                      }`}
                    />
                  </button>
                  <div
                    className={`px-8 text-gray-700 transition-all duration-300 ease-in-out ${
                      isOpen ? "max-h-40 pb-4" : "max-h-0"
                    }`}
                    style={{ overflow: "hidden" }}
                  >
                    <p className="leading-relaxed">{benefit.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <h2 className="text-3xl font-medium mb-16">Pepcut Finance today</h2>
          <div className="grid grid-cols-2 gap-8">
            <div className="border-b border-gray-300 pb-8">
              <h2 className="text-5xl font-medium text-blue-600 pb-2">2B+</h2>
              <p className="font-medium text-lg">
                Transactions Processing on average
              </p>
            </div>

            <div className="border-b border-gray-300 pb-8">
              <h2 className="text-5xl font-medium text-blue-600 pb-2">50K+</h2>
              <p className="font-medium text-lg">
                Companies activly use Pepcut Finance
              </p>
            </div>

            <div className="border-b border-gray-300 pb-8">
              <h2 className="text-5xl font-medium text-blue-600 pb-2">500+</h2>
              <p className="font-medium text-lg">
                Saved work hours on average per company
              </p>
            </div>

            <div className="border-b border-gray-300 pb-8">
              <h2 className="text-5xl font-medium text-blue-600 pb-2">50M+</h2>
              <p className="font-medium text-lg">
                Saved on Taxivation on average
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
