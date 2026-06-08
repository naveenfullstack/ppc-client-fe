"use client";

import { useEffect, useState, type UIEvent } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import CountrySelector from "@/shared/components/CountrySelector";
import { useToast } from "@/shared/components/alerts";
import { apiClient, API_ENDPOINTS } from "@/shared/config/api";

interface AvailableNumber {
  address_requirements: string;
  beta: boolean;
  capabilities: {
    MMS: boolean;
    SMS: boolean;
    voice: boolean;
    fax?: boolean;
  };
  friendly_name: string;
  iso_country: string;
  locality?: string;
  region?: string;
  phone_number: string;
}

interface NumberPriceResponse {
  country: string;
  iso_country: string;
  phone_number_prices: {
    base_price: string;
    current_price: string;
    number_type: string;
  }[];
  price_unit: string;
  url: string;
}

export default function BuyNumberPage() {
  const [countryCode, setCountryCode] = useState<string>("US");
  const [voice, setVoice] = useState(true);
  const [sms, setSms] = useState(false);
  const [mms, setMms] = useState(false);
  const [fax, setFax] = useState(false);
  const [searchPart, setSearchPart] = useState("");
  const [searchMode, setSearchMode] = useState<"last" | "first">("last");
  const [searchRegion, setSearchRegion] = useState("");
  const [availableNumbers, setAvailableNumbers] = useState<AvailableNumber[]>(
    [],
  );
  const [localBasePrice, setLocalBasePrice] = useState<string | null>(null);
  const [priceUnit, setPriceUnit] = useState<string>("");
  const [page, setPage] = useState(0);
  const [pageSize] = useState(20);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isBuying, setIsBuying] = useState(false);
  const [buyingNumber, setBuyingNumber] = useState<string | null>(null);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchNumberPrice = async (country: string) => {
    try {
      const response = await apiClient.get<NumberPriceResponse>(
        API_ENDPOINTS.NUMBER_PRICES(country.toUpperCase()),
      );

      const localPrice = response.data.phone_number_prices.find(
        (price) => price.number_type.toLowerCase() === "local",
      );

      setLocalBasePrice(localPrice?.base_price ?? null);
      setPriceUnit(response.data.price_unit ?? "");
    } catch (fetchError) {
      console.error(fetchError);
      setLocalBasePrice(null);
      setPriceUnit("");
    }
  };

  const router = useRouter();
  const { success, error: showError } = useToast();

  useEffect(() => {
    const savedWorkspace = Cookies.get("pepcut_selected_workspace");
    if (savedWorkspace) {
      try {
        const workspace = JSON.parse(savedWorkspace);
        setWorkspaceId(workspace.workspaceId || null);
      } catch (cookieError) {
        showError("Unable to parse current workspace.");
      }
    }
  }, [showError]);

  const fetchAvailableNumbers = async (requestedPage = 0, append = false) => {
    if (append) {
      setIsLoadingMore(true);
    } else {
      setIsLoading(true);
      setError(null);
    }

    try {
      if (!append) {
        setPage(requestedPage);
        setHasMore(true);
      }

      await fetchNumberPrice(countryCode);

      const params: Record<string, string | number> = {
        country: countryCode.toLowerCase(),
        page: requestedPage,
        pageSize,
      };

      if (voice) params.voice = "true";
      if (sms) params.sms = "true";
      if (mms) params.mms = "true";
      if (fax) params.fax = "true";
      if (searchPart.trim()) {
        if (searchMode === "last") {
          params.lastPart = searchPart.trim();
        } else {
          params.firstPart = searchPart.trim();
        }
      }
      if (searchRegion.trim()) {
        params.InRegion = searchRegion.trim();
      }

      const response = await apiClient.get<{
        available_phone_numbers: AvailableNumber[];
        next_page_uri?: string | null;
        next_page_url?: string | null;
      }>(API_ENDPOINTS.AVAILABLE_NUMBERS, { params });

      const nextPageUri =
        response.data.next_page_uri || response.data.next_page_url;
      const receivedNumbers = response.data.available_phone_numbers || [];

      setAvailableNumbers((prev) =>
        append ? [...prev, ...receivedNumbers] : receivedNumbers,
      );
      setHasMore(Boolean(nextPageUri) || receivedNumbers.length === pageSize);
      if (append) {
        setPage(requestedPage);
      }
    } catch (fetchError) {
      console.error(fetchError);
      setError("Unable to load available phone numbers. Please try again.");
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  const handleBuyNumber = async (phoneNumber: string) => {
    if (!workspaceId) {
      showError(
        "No workspace selected. Please select a workspace before buying a number.",
      );
      return;
    }

    setIsBuying(true);
    setBuyingNumber(phoneNumber);

    try {
      await apiClient.post(API_ENDPOINTS.BUY_NUMBER, {
        workspaceId,
        phoneNumber,
      });

      success(`Number ${phoneNumber} purchased successfully.`);
      router.push("/dashboard/cellular/active-numbers");
    } catch (buyError: any) {
      console.error(buyError);

      const responseData = buyError?.response?.data;
      const backendMessage = responseData?.message || responseData?.error?.message;
      const toastDescription = "Can't purchase a number right now. Please try again later or contact support if the issue persists.";

      showError(
        backendMessage || "Failed to purchase number. Please try again.",
        {
          description: toastDescription,
        },
      );
    } finally {
      setIsBuying(false);
      setBuyingNumber(null);
    }
  };

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    const target = event.currentTarget;
    if (
      isLoading ||
      isLoadingMore ||
      !hasMore ||
      target.scrollHeight - target.scrollTop - target.clientHeight > 100
    ) {
      return;
    }

    fetchAvailableNumbers(page + 1, true);
  };

  useEffect(() => {
    fetchAvailableNumbers();
  }, []);

  return (
    <DashboardLayout menu="cellular">
      <div className="p-4 space-y-6">
        <h1 className="text-2xl font-semibold text-gray-900">Buy A Number</h1>
        <div className="flex flex-wrap items-end justify-start gap-6">
          <div className="w-full max-w-[350px] space-y-2">
            <p className="font-medium">Country</p>
            <CountrySelector
              value={countryCode}
              onChange={(c) => setCountryCode(c.code)}
              placeholder="Search..."
              showPhoneCode={true}
            />
          </div>

          <div className="w-fit space-y-2">
            <p className="font-medium">Capabilities</p>
            <div className="flex flex-wrap gap-6">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="voice"
                  name="voice"
                  checked={voice}
                  onChange={(event) => setVoice(event.target.checked)}
                />
                <label htmlFor="voice" className="ml-2 text-sm text-gray-700">
                  Voice
                </label>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="sms"
                  name="sms"
                  checked={sms}
                  onChange={(event) => setSms(event.target.checked)}
                />
                <label htmlFor="sms" className="ml-2 text-sm text-gray-700">
                  SMS
                </label>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="mms"
                  name="mms"
                  checked={mms}
                  onChange={(event) => setMms(event.target.checked)}
                />
                <label htmlFor="mms" className="ml-2 text-sm text-gray-700">
                  MMS
                </label>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="fax"
                  name="fax"
                  checked={fax}
                  onChange={(event) => setFax(event.target.checked)}
                />
                <label htmlFor="fax" className="ml-2 text-sm text-gray-700">
                  Fax
                </label>
              </div>
            </div>
          </div>

          <div className="w-full max-w-[260px] space-y-2">
            <p className="font-medium">Number search</p>
            <div className="w-full border rounded border-gray-300 p-1.5 text-sm flex items-center gap-2 bg-white">
              <div className="flex shrink-0 gap-3 border-r border-gray-300 pr-3">
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="radio"
                    name="searchMode"
                    value="last"
                    checked={searchMode === "last"}
                    onChange={() => setSearchMode("last")}
                  />
                  Last
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="radio"
                    name="searchMode"
                    value="first"
                    checked={searchMode === "first"}
                    onChange={() => setSearchMode("first")}
                  />
                  First
                </label>
              </div>
              <input
                type="text"
                placeholder={`Search by ${searchMode === "last" ? "last" : "first"} digits...`}
                value={searchPart}
                onChange={(event) => setSearchPart(event.target.value)}
                className="w-full outline-none"
              />
            </div>
          </div>

          <div className="w-full max-w-[140px] space-y-2">
            <p className="font-medium">Region</p>
            <div className="w-full border rounded border-gray-300 p-1.5 text-sm flex items-center gap-2 bg-white">
              <input
                type="text"
                placeholder="Enter region code..."
                value={searchRegion}
                onChange={(event) => setSearchRegion(event.target.value)}
                className="w-full outline-none"
              />
            </div>
          </div>

          <button
            onClick={() => fetchAvailableNumbers(0, false)}
            disabled={isLoading}
            className="self-end px-4 py-1.5 bg-blue-600 text-white font-medium rounded hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? "Searching..." : "Search"}
          </button>
        </div>

        {error ? (
          <div className="rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        <div className="bg-white border border-gray-200 rounded overflow-hidden">
          <div
            className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-246px)]"
            onScroll={handleScroll}
          >
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[120px]">
                    Number
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[120px]">
                    Name
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[160px]">
                    Region
                  </th>
                  <th className="px-3 py-2 text-center text-xs font-normal text-gray-500 min-w-[60px]">
                    Voice
                  </th>
                  <th className="px-3 py-2 text-center text-xs font-normal text-gray-500 min-w-[60px]">
                    SMS
                  </th>
                  <th className="px-3 py-2 text-center text-xs font-normal text-gray-500 min-w-[60px]">
                    MMS
                  </th>
                  <th className="px-3 py-2 text-center text-xs font-normal text-gray-500 min-w-[60px]">
                    Fax
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[170px]">
                    Address Requirement
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[80px]">
                    Price
                  </th>
                  <th className="pl-8 pr-3 py-2 text-center text-xs font-normal text-gray-500 min-w-[150px] sticky right-0 bg-gray-50">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {availableNumbers.length === 0 ? (
                  <tr className="border-b border-gray-100 bg-white">
                    <td
                      colSpan={10}
                      className="px-3 py-4 text-center text-sm text-gray-500"
                    >
                      {isLoading
                        ? "Loading available numbers..."
                        : "No available phone numbers found."}
                    </td>
                  </tr>
                ) : (
                  availableNumbers.map((number) => (
                    <tr
                      key={number.phone_number}
                      className="border-b border-gray-100 hover:bg-gray-50 bg-white"
                    >
                      <td className="px-3 py-2.5 text-xs text-gray-900">
                        {number.phone_number}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-600">
                        {number.friendly_name}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-600">
                        {number.locality}, {number.region}, {number.iso_country}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-center ${number.capabilities.voice ? "text-green-600" : "text-red-500"}`}
                      >
                        {number.capabilities.voice ? "✓" : "✕"}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-center ${number.capabilities.SMS ? "text-green-600" : "text-red-500"}`}
                      >
                        {number.capabilities.SMS ? "✓" : "✕"}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-center ${number.capabilities.MMS ? "text-green-600" : "text-red-500"}`}
                      >
                        {number.capabilities.MMS ? "✓" : "✕"}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-center ${number.capabilities.fax ? "text-green-600" : "text-red-500"}`}
                      >
                        {number.capabilities.fax ? "✓" : "✕"}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-600">
                        {number.address_requirements}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-900 font-medium">
                        {localBasePrice ? `$ ${localBasePrice}` : "—"}
                      </td>
                      <td className="pl-8 pr-3 py-2.5 sticky right-0 bg-white">
                        <div className="flex justify-center">
                          <button
                            onClick={() => handleBuyNumber(number.phone_number)}
                            disabled={isBuying}
                            className="text-xs text-blue-600 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {isBuying && buyingNumber === number.phone_number
                              ? "Buying..."
                              : "Buy Number"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
                {isLoadingMore ? (
                  <tr className="border-b border-gray-100 bg-white">
                    <td
                      colSpan={10}
                      className="px-3 py-4 text-center text-sm text-gray-500"
                    >
                      Loading more numbers...
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
