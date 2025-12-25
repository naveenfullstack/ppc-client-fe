"use client";

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface Ticket {
    id: string;
    title: string;
    description: string;
    status: "Open" | "In Progress" | "Awaiting" | "Closed";
    priority: "Low" | "Medium" | "High" | "Critical";
    createdAt: string;
    updatedAt: string;
}

export default function SupportPage() {
    const router = useRouter();
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [priorityFilter, setPriorityFilter] = useState<string>("all");

    // Demo tickets data
    const [tickets] = useState<Ticket[]>([
        {
            id: "233",
            title: "Product not received",
            description: "Hello, I ordered but did not receive...",
            status: "Awaiting",
            priority: "Medium",
            createdAt: "2 days ago",
            updatedAt: "3h ago",
        },
        {
            id: "232",
            title: "Faulty product",
            description: "Hello, I ordered but did not receive...",
            status: "Closed",
            priority: "Low",
            createdAt: "2 days ago",
            updatedAt: "4h ago",
        },
        {
            id: "234",
            title: "Hey, I need emergency",
            description: "Hello, I ordered but did not receive...",
            status: "In Progress",
            priority: "High",
            createdAt: "01 Jan 23",
            updatedAt: "9h ago",
        },
        {
            id: "231",
            title: "My product is faulty",
            description: "Hello, I ordered but did not receive...",
            status: "Open",
            priority: "Critical",
            createdAt: "29 Feb 23",
            updatedAt: "1d ago",
        },
    ]);

    const filteredTickets = tickets.filter((ticket) => {
        const matchesStatus = statusFilter === "all" || ticket.status === statusFilter;
        const matchesPriority = priorityFilter === "all" || ticket.priority === priorityFilter;
        return matchesStatus && matchesPriority;
    });

    const getStatusColor = (status: string) => {
        switch (status) {
            case "Open": return "text-blue-700 bg-blue-50";
            case "In Progress": return "text-orange-700 bg-orange-50";
            case "Awaiting": return "text-yellow-700 bg-yellow-50";
            case "Closed": return "text-green-700 bg-green-50";
            default: return "text-gray-700 bg-gray-50";
        }
    };

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case "Low": return "text-green-700 bg-green-50";
            case "Medium": return "text-yellow-700 bg-yellow-50";
            case "High": return "text-orange-700 bg-orange-50";
            case "Critical": return "text-red-700 bg-red-50";
            default: return "text-gray-700 bg-gray-50";
        }
    };

    return (
        <DashboardLayout>
            <div className="p-6">
                {/* Header */}
                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-gray-900 mb-1">Support</h1>
                    <p className="text-sm text-gray-600">Manage your support tickets and requests</p>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    <div className="bg-white border border-gray-200 rounded-lg p-4">
                        <p className="text-xs text-gray-600 mb-1">Open tickets</p>
                        <p className="text-2xl font-bold text-gray-900">20</p>
                    </div>

                    <div className="bg-white border border-gray-200 rounded-lg p-4">
                        <p className="text-xs text-gray-600 mb-1">Waiting reply</p>
                        <p className="text-2xl font-bold text-gray-900">24</p>
                    </div>

                    <div className="bg-white border border-gray-200 rounded-lg p-4">
                        <p className="text-xs text-gray-600 mb-1">Active tickets</p>
                        <p className="text-2xl font-bold text-gray-900">29</p>
                    </div>

                    <div className="bg-white border border-gray-200 rounded-lg p-4">
                        <p className="text-xs text-gray-600 mb-1">Resolved tickets</p>
                        <p className="text-2xl font-bold text-gray-900">05</p>
                    </div>
                </div>

                {/* Filters and Actions */}
                <div className="bg-white border border-gray-200 rounded-lg p-4 mb-4">
                    <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                        <div className="flex flex-col md:flex-row gap-3 flex-1 w-full md:w-auto items-start md:items-center">
                            {/* Status Filter */}
                            <div className="w-full md:w-auto md:min-w-[150px]">
                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="w-full px-4 py-2 text-sm text-gray-900 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white appearance-none cursor-pointer"
                                    style={{
                                        backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                                        backgroundPosition: 'right 0.5rem center',
                                        backgroundRepeat: 'no-repeat',
                                        backgroundSize: '1.5em 1.5em',
                                        paddingRight: '2.5rem'
                                    }}
                                >
                                    <option value="all">All Status</option>
                                    <option value="Open">Open</option>
                                    <option value="In Progress">In Progress</option>
                                    <option value="Awaiting">Awaiting</option>
                                    <option value="Closed">Closed</option>
                                </select>
                            </div>

                            {/* Priority Filter */}
                            <div className="w-full md:w-auto md:min-w-[150px]">
                                <select
                                    value={priorityFilter}
                                    onChange={(e) => setPriorityFilter(e.target.value)}
                                    className="w-full px-4 py-2 text-sm text-gray-900 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white appearance-none cursor-pointer"
                                    style={{
                                        backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                                        backgroundPosition: 'right 0.5rem center',
                                        backgroundRepeat: 'no-repeat',
                                        backgroundSize: '1.5em 1.5em',
                                        paddingRight: '2.5rem'
                                    }}
                                >
                                    <option value="all">All Priority</option>
                                    <option value="Low">Low</option>
                                    <option value="Medium">Medium</option>
                                    <option value="High">High</option>
                                    <option value="Critical">Critical</option>
                                </select>
                            </div>

                            {/* Reset Filters */}
                            <button
                                onClick={() => {
                                    setStatusFilter("all");
                                    setPriorityFilter("all");
                                }}
                                className="w-full md:w-auto px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors whitespace-nowrap"
                            >
                                Reset Filters
                            </button>
                        </div>

                        {/* Create Ticket Button */}
                        <button
                            onClick={() => router.push("/dashboard/support/create-ticket")}
                            className="w-full md:w-auto px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                            </svg>
                            Create Ticket
                        </button>
                    </div>
                </div>

                {/* Tickets List */}
                <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-gray-200 bg-gray-50">
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                        Title
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                        Status
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                        Priority
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                        Created at
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {filteredTickets.map((ticket) => (
                                    <tr key={ticket.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div>
                                                <p className="text-sm font-medium text-gray-900">
                                                    {ticket.title} <span className="text-gray-400">#{ticket.id}</span>
                                                </p>
                                                <p className="text-xs text-gray-500 mt-1">{ticket.description}</p>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(ticket.status)}`}>
                                                {ticket.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getPriorityColor(ticket.priority)}`}>
                                                {ticket.priority}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2 text-sm text-gray-600">
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                </svg>
                                                {ticket.createdAt}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <button
                                                onClick={() => router.push(`/dashboard/support/${ticket.id}`)}
                                                className="px-4 py-2 text-sm font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                                            >
                                                View Chat
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {filteredTickets.length === 0 && (
                        <div className="text-center py-12">
                            <svg className="mx-auto w-12 h-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                            </svg>
                            <p className="text-sm text-gray-600">No tickets found</p>
                        </div>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
}
