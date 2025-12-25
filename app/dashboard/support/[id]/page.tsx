"use client";

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useState } from "react";
import { useRouter, useParams } from "next/navigation";

interface Message {
    id: string;
    sender: "user" | "support";
    senderName: string;
    content: string;
    timestamp: string;
    isYou?: boolean;
}

export default function TicketChatPage() {
    const router = useRouter();
    const params = useParams();
    const ticketId = params.id as string;

    const [message, setMessage] = useState("");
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

    return (
        <DashboardLayout>
            <div className="flex flex-col h-[calc(100vh-80px)]">
                {/* Header */}
                <div className="border-b border-gray-200 bg-white px-6 py-4">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => router.push("/dashboard/support")}
                            className="text-gray-600 hover:text-gray-900"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                        <div>
                            <h1 className="text-lg font-semibold text-gray-900">Ticket #{ticketId}</h1>
                            <p className="text-xs text-gray-500">Support conversation</p>
                        </div>
                    </div>
                </div>

                {/* Messages Container */}
                <div className="flex-1 overflow-y-auto bg-gray-50 p-6">
                    <div className="max-w-4xl mx-auto space-y-4">
                        {/* Date Divider */}
                        <div className="flex items-center justify-center">
                            <div className="bg-white px-4 py-1 rounded-full border border-gray-200">
                                <span className="text-xs text-gray-600">Today, Jan 30</span>
                            </div>
                        </div>

                        {messages.map((msg) => (
                            <div key={msg.id} className={`flex ${msg.isYou ? 'justify-end' : 'justify-start'}`}>
                                <div className={`flex gap-3 max-w-2xl ${msg.isYou ? 'flex-row-reverse' : 'flex-row'}`}>
                                    {/* Avatar */}
                                    {!msg.isYou && (
                                        <div className="flex-shrink-0">
                                            <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center">
                                                <span className="text-xs font-medium text-gray-700">
                                                    {msg.senderName.charAt(0)}
                                                </span>
                                            </div>
                                        </div>
                                    )}

                                    {/* Message Content */}
                                    <div className={`flex flex-col ${msg.isYou ? 'items-end' : 'items-start'}`}>
                                        {!msg.isYou && (
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="text-xs font-medium text-gray-900">{msg.senderName}</span>
                                                <span className="text-xs text-gray-500">{msg.timestamp}</span>
                                            </div>
                                        )}
                                        <div
                                            className={`rounded-lg px-4 py-2 ${
                                                msg.isYou
                                                    ? 'bg-blue-600 text-white'
                                                    : 'bg-white text-gray-900 border border-gray-200'
                                            }`}
                                        >
                                            <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                                        </div>
                                        {msg.isYou && (
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className="text-xs text-gray-500">{msg.timestamp}</span>
                                                <span className="text-xs text-gray-500">{msg.senderName}</span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Avatar for "You" messages */}
                                    {msg.isYou && (
                                        <div className="flex-shrink-0">
                                            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                                                <span className="text-xs font-medium text-blue-700">Y</span>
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
                    <div className="max-w-4xl mx-auto">
                        <form onSubmit={handleSend} className="flex items-center gap-3">
                            <button
                                type="button"
                                className="text-gray-400 hover:text-gray-600"
                                title="Voice message"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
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
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                                </svg>
                            </button>

                            <button
                                type="button"
                                className="text-gray-400 hover:text-gray-600"
                                title="Emoji"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </button>

                            <button
                                type="submit"
                                className="text-gray-400 hover:text-blue-600"
                                title="Send message"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                </svg>
                            </button>

                            <button
                                type="button"
                                className="text-gray-400 hover:text-gray-600"
                                title="Location"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
