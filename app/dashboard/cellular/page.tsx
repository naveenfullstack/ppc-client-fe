"use client";

// Prevent static generation for this blocked route
export const dynamic = "force-dynamic";

import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useState } from "react";
import { IoIosSearch, IoMdAdd } from "react-icons/io";
import { MdCall, MdCallEnd } from "react-icons/md";
import { IoChatboxOutline } from "react-icons/io5";
import { MdArrowBack } from "react-icons/md";
import { CallWidget, type CallState } from "@/shared/components/alerts";

interface Message {
  id: string;
  sender: "user" | "support";
  senderName: string;
  content: string;
  timestamp: string;
  isYou?: boolean;
}

export default function CellularPage() {
  const [message, setMessage] = useState("");
  const [newNumber, setNewNumber] = useState("");
  const [selectedConversation, setSelectedConversation] = useState<
    string | null
  >(null);
  const [newConversationOpen, setNewConversationOpen] = useState(false);
  const [callWidgetOpen, setCallWidgetOpen] = useState(false);
  const [callState, setCallState] = useState<CallState>(null);
  const [callContact, setCallContact] = useState("");
  const [callIsIncoming, setCallIsIncoming] = useState(false);
  const [messages] = useState<Message[]>([
    {
      id: "1",
      sender: "user",
      senderName: "Mas Happy",
      content: "Guyss tahun depan liburan ke Jepun! 🔥🔥",
      timestamp: "06:00 PM",
    },
    {
      id: "2",
      sender: "user",
      senderName: "Mas Happy",
      content: "Minta tolong nanti dibuatin pembagian tugas kaya biasa",
      timestamp: "06:00 PM",
    },
    {
      id: "3",
      sender: "support",
      senderName: "You",
      content: "Gokil!",
      timestamp: "05:02 PM",
      isYou: true,
    },
    {
      id: "4",
      sender: "user",
      senderName: "Mas Rohmad",
      content: "Tenan kr???",
      timestamp: "05:01 PM",
    },
    {
      id: "5",
      sender: "user",
      senderName: "Mas Happy",
      content: "@Mas Listian @Fazas @Mas Nayu",
      timestamp: "05:01 PM",
    },
    {
      id: "6",
      sender: "user",
      senderName: "Mas Happy",
      content: "Mintol Cok Figma ini dong\nhttps://www.figma.com/file/qcopy...",
      timestamp: "05:01 PM",
    },
    {
      id: "7",
      sender: "support",
      senderName: "You",
      content: "Wokee siap masi ulwi cok 🔥🔥",
      timestamp: "05:12 PM",
      isYou: true,
    },
  ]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim()) {
      // Handle sending message
      console.log("Sending message:", message);
      setMessage("");
    }
  };

  const handleAnswerCall = () => {
    setCallState("in-call");
  };

  const handleDeclineCall = () => {
    setCallWidgetOpen(false);
    setCallState(null);
    setCallContact("");
  };

  const handleHangupCall = () => {
    setCallWidgetOpen(false);
    setCallState(null);
    setCallContact("");
  };

  const handleMuteCall = () => {
    console.log("Call muted");
  };

  const handleInitiateCall = (
    number: string,
    contactName: string = "Unknown",
  ) => {
    if (number.trim()) {
      setCallContact(number);
      setCallState("ringing");
      setCallIsIncoming(false);
      setCallWidgetOpen(true);
    }
  };

  return (
    <DashboardLayout menu="cellular">
      <CallWidget
        isOpen={callWidgetOpen}
        state={callState}
        contactName={callContact}
        contactNumber={callContact}
        isIncoming={callIsIncoming}
        onAnswer={handleAnswerCall}
        onDecline={handleDeclineCall}
        onHangup={handleHangupCall}
        onMute={handleMuteCall}
      />
      <div className="flex">
        <div className="w-full max-w-[350px] border-r border-gray-300 p-4 space-y-3">
          <div className="flex justify-between items-center duration-300 transition">
            <div className="flex items-center gap-2">
              {newConversationOpen && (
                <MdArrowBack
                  onClick={() => setNewConversationOpen(false)}
                  className="text-xl"
                />
              )}
              <p className="font-medium text-xl">Conversations</p>
            </div>
            <IoMdAdd
              onClick={() => setNewConversationOpen(true)}
              className="text-xl"
            />
          </div>

          {!newConversationOpen ? (
            <div>
              <div className="w-full border rounded border-gray-300 p-1.5 text-sm flex items-center gap-2 bg-white">
                <IoIosSearch className="text-gray-500 text-lg" />
                <input
                  type="text"
                  placeholder="Search..."
                  className="outline-none"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>

              <div>
                {/* Conversation List */}
                <div className="mt-4 space-y-2">
                  {/* Conversation Item - Mas Happy */}
                  <div
                    onClick={() => setSelectedConversation("Mas Happy")}
                    className={`flex items-center gap-3 p-2 rounded cursor-pointer transition ${
                      selectedConversation === "Mas Happy"
                        ? "bg-blue-100"
                        : "hover:bg-gray-100"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
                      <span className="text-xs font-medium text-gray-700">
                        MH
                      </span>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        Mas Happy
                      </p>
                      <p className="text-xs text-gray-500">
                        Hey, are you there?
                      </p>
                    </div>
                    <span className="text-xs text-gray-400">2:45 PM</span>
                    <p className="bg-blue-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      1
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  {/* Conversation Item - 055 484 5745 */}
                  <div
                    onClick={() => setSelectedConversation("055 484 5745")}
                    className={`flex items-center gap-3 p-2 rounded cursor-pointer transition ${
                      selectedConversation === "055 484 5745"
                        ? "bg-blue-100"
                        : "hover:bg-gray-100"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
                      <span className="text-xs font-medium text-gray-700">
                        ?
                      </span>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        055 484 5745
                      </p>
                      <p className="text-xs text-gray-500">
                        Hey, are you there?
                      </p>
                    </div>
                    <span className="text-xs text-gray-400">2:45 PM</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <input
                className="border rounded border-gray-300 w-full p-2 outline-none placeholder:text-sm font-medium placeholder:font-normal text-xl bg-white"
                placeholder="Enter phone number..."
                value={newNumber}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9+]/g, "");
                  setNewNumber(val);
                }}
              />
              <div className="grid grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => setNewNumber((prev) => prev + "1")}
                  className="border rounded border-gray-300 bg-white p-2 font-medium text-xl hover:bg-gray-50 active:bg-gray-100"
                >
                  1
                </button>
                <button
                  type="button"
                  onClick={() => setNewNumber((prev) => prev + "2")}
                  className="border rounded border-gray-300 bg-white p-2 font-medium text-xl hover:bg-gray-50 active:bg-gray-100"
                >
                  2
                </button>
                <button
                  type="button"
                  onClick={() => setNewNumber((prev) => prev + "3")}
                  className="border rounded border-gray-300 bg-white p-2 font-medium text-xl hover:bg-gray-50 active:bg-gray-100"
                >
                  3
                </button>
                <button
                  type="button"
                  onClick={() => setNewNumber((prev) => prev + "4")}
                  className="border rounded border-gray-300 bg-white p-2 font-medium text-xl hover:bg-gray-50 active:bg-gray-100"
                >
                  4
                </button>
                <button
                  type="button"
                  onClick={() => setNewNumber((prev) => prev + "5")}
                  className="border rounded border-gray-300 bg-white p-2 font-medium text-xl hover:bg-gray-50 active:bg-gray-100"
                >
                  5
                </button>
                <button
                  type="button"
                  onClick={() => setNewNumber((prev) => prev + "6")}
                  className="border rounded border-gray-300 bg-white p-2 font-medium text-xl hover:bg-gray-50 active:bg-gray-100"
                >
                  6
                </button>
                <button
                  type="button"
                  onClick={() => setNewNumber((prev) => prev + "7")}
                  className="border rounded border-gray-300 bg-white p-2 font-medium text-xl hover:bg-gray-50 active:bg-gray-100"
                >
                  7
                </button>
                <button
                  type="button"
                  onClick={() => setNewNumber((prev) => prev + "8")}
                  className="border rounded border-gray-300 bg-white p-2 font-medium text-xl hover:bg-gray-50 active:bg-gray-100"
                >
                  8
                </button>
                <button
                  type="button"
                  onClick={() => setNewNumber((prev) => prev + "9")}
                  className="border rounded border-gray-300 bg-white p-2 font-medium text-xl hover:bg-gray-50 active:bg-gray-100"
                >
                  9
                </button>

                <button
                  type="button"
                  onClick={() => setNewNumber((prev) => prev + "0")}
                  className="border rounded col-span-2 border-gray-300 bg-white p-2 font-medium text-xl hover:bg-gray-50 active:bg-gray-100"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={() => setNewNumber((prev) => prev + "+")}
                  className="border rounded border-gray-300 bg-white p-2 font-medium text-xl hover:bg-gray-50 active:bg-gray-100"
                >
                  +
                </button>
                <div className="col-span-3 flex justify-center gap-20 text-3xl mt-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleInitiateCall(newNumber, "Phone Number")
                    }
                    className="text-gray-600 hover:text-blue-600 transition"
                    title="Call"
                  >
                    <MdCall />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (newNumber.trim()) {
                        setSelectedConversation(newNumber);
                        setNewConversationOpen(false);
                        setNewNumber("");
                      }
                    }}
                    className="text-gray-600 hover:text-blue-600 transition"
                    title="Chat"
                  >
                    <IoChatboxOutline />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        {selectedConversation ? (
          <div className="flex w-full flex-col h-[calc(100vh-60px)]">
            {/* Header */}
            <div className="border-b border-gray-200 bg-white px-6 py-4 flex items-center justify-between">
              <div>
                <h1 className="text-lg font-semibold text-gray-900">
                  {selectedConversation}
                </h1>
                <p className="text-xs text-gray-500">Default</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleInitiateCall(
                    selectedConversation || "",
                    selectedConversation || "Unknown",
                  )
                }
                className="text-2xl text-gray-600 hover:text-blue-600 transition"
              >
                <MdCall />
              </button>
            </div>

            {/* Messages Container */}
            <div className="flex-1 overflow-y-auto bg-gray-50 p-6">
              <div className="px-4 space-y-4">
                {/* Date Divider */}
                <div className="flex items-center justify-center">
                  <div className="bg-white px-4 py-1 rounded-full border border-gray-200">
                    <span className="text-xs text-gray-600">Today, Jan 30</span>
                  </div>
                </div>

                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.isYou ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`flex gap-3 max-w-2xl ${msg.isYou ? "flex-row-reverse" : "flex-row"}`}
                    >
                      {/* Message Content */}
                      <div
                        className={`flex flex-col ${msg.isYou ? "items-end" : "items-start"}`}
                      >
                        <div
                          className={`rounded-lg px-4 py-2 ${
                            msg.isYou
                              ? "bg-blue-600 text-white"
                              : "bg-white text-gray-900 border border-gray-200"
                          }`}
                        >
                          <p className="text-sm whitespace-pre-wrap">
                            {msg.content}
                          </p>
                        </div>
                        {!msg.isYou && (
                          <div className="flex items-center gap-2 my-1">
                            <span className="text-xs text-gray-500">
                              {msg.timestamp}
                            </span>
                          </div>
                        )}
                        {msg.isYou && (
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-gray-500">
                              {msg.timestamp}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Avatar for "You" messages */}
                      {msg.isYou && (
                        <div className="flex-shrink-0">
                          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                            <span className="text-xs font-medium text-blue-700">
                              Y
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Message Input */}
            <div className="border-t border-gray-200 bg-white px-6 py-4">
              <div className="w-full">
                <form onSubmit={handleSend} className="flex items-center gap-3">
                  <button
                    type="button"
                    className="text-gray-400 hover:text-gray-600"
                    title="Voice message"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                      />
                    </svg>
                  </button>

                  <div className="flex-1 relative">
                    <input
                      type="text"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Type a message"
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-gray-900 placeholder:text-gray-400"
                    />
                  </div>

                  <button
                    type="button"
                    className="text-gray-400 hover:text-gray-600"
                    title="Attach file"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
                      />
                    </svg>
                  </button>

                  <button
                    type="button"
                    className="text-gray-400 hover:text-gray-600"
                    title="Emoji"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </button>

                  <button
                    type="submit"
                    className="text-gray-400 hover:text-blue-600"
                    title="Send message"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                      />
                    </svg>
                  </button>

                  <button
                    type="button"
                    className="text-gray-400 hover:text-gray-600"
                    title="Location"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                  </button>
                </form>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex w-full flex-col h-[calc(100vh-60px)] items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="rounded-full bg-blue-100 p-6">
                  <IoChatboxOutline className="text-5xl text-blue-600" />
                </div>
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-semibold text-gray-800">
                  No conversation selected
                </h2>
                <p className="text-gray-500 text-base max-w-sm">
                  Choose a conversation from the list on the left or create a
                  new one with the + button to start chatting.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
