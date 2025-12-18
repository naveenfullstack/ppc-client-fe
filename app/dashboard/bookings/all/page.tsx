"use client"

import { useState } from "react";
import DefaultHeader from "@/shared/components/header/dashboardHeader";
import DefaultSideMenu from "@/shared/components/sideMenu/defaultSideMenu";
import ProtectedRoute from "@/shared/components/ProtectedRoute";

interface Booking {
    id: number;
    customerName: string;
    service: string;
    date: string;
    time: string;
    duration: string;
    status: "confirmed" | "pending" | "completed" | "cancelled";
    branch: string;
    customerEmail: string;
    customerPhone: string;
    price: string;
    notes?: string;
    staff?: string;
    paymentStatus: "paid" | "unpaid" | "partially_paid";
    bookingPlacedDate: string;
}

export default function AllBookingsPage() {
    const [expandedBooking, setExpandedBooking] = useState<number | null>(null);

    // Sample booking data
    const bookings: Booking[] = [
        {
            id: 1,
            customerName: "John Smith",
            service: "Haircut & Styling",
            date: "21 September 2025",
            time: "10:00 AM",
            duration: "45 min",
            status: "confirmed",
            branch: "Main Street Branch",
            customerEmail: "john.smith@example.com",
            customerPhone: "+1 (555) 123-4567",
            price: "$45.00",
            notes: "Customer prefers short hair",
            staff: "Sarah Johnson",
            paymentStatus: "paid",
            bookingPlacedDate: "15 September 2025"
        },
        {
            id: 2,
            customerName: "Emily Davis",
            service: "Manicure & Pedicure",
            date: "21 September 2025",
            time: "11:30 AM",
            duration: "60 min",
            status: "pending",
            branch: "Downtown Branch",
            customerEmail: "emily.davis@example.com",
            customerPhone: "+1 (555) 234-5678",
            price: "$65.00",
            staff: "Maria Garcia",
            paymentStatus: "unpaid",
            bookingPlacedDate: "18 September 2025"
        },
        {
            id: 3,
            customerName: "Michael Brown",
            service: "Massage Therapy",
            date: "21 September 2025",
            time: "02:00 PM",
            duration: "90 min",
            status: "completed",
            branch: "Main Street Branch",
            customerEmail: "michael.brown@example.com",
            customerPhone: "+1 (555) 345-6789",
            price: "$120.00",
            notes: "Deep tissue massage requested",
            staff: "David Lee",
            paymentStatus: "paid",
            bookingPlacedDate: "19 September 2025"
        },
        {
            id: 4,
            customerName: "Sarah Wilson",
            service: "Facial Treatment",
            date: "22 September 2025",
            time: "03:30 PM",
            duration: "75 min",
            status: "cancelled",
            branch: "Downtown Branch",
            customerEmail: "sarah.wilson@example.com",
            customerPhone: "+1 (555) 456-7890",
            price: "$85.00",
            staff: "Jessica Chen",
            paymentStatus: "unpaid",
            bookingPlacedDate: "20 September 2025"
        }
    ];

    const getStatusColor = (status: string) => {
        switch (status) {
            case "confirmed":
                return "bg-green-100 text-green-700";
            case "pending":
                return "bg-yellow-100 text-yellow-700";
            case "completed":
                return "bg-blue-100 text-blue-700";
            case "cancelled":
                return "bg-red-100 text-red-700";
            default:
                return "bg-gray-100 text-gray-700";
        }
    };

    const getPaymentStatusColor = (status: string) => {
        switch (status) {
            case "paid":
                return "bg-green-100 text-green-700";
            case "unpaid":
                return "bg-red-100 text-red-700";
            case "partially_paid":
                return "bg-yellow-100 text-yellow-700";
            default:
                return "bg-gray-100 text-gray-700";
        }
    };

    const handleStatusChange = (bookingId: number, newStatus: string) => {
        // TODO: Implement status change logic
        console.log(`Changing booking ${bookingId} to status: ${newStatus}`);
    };

    const toggleExpand = (bookingId: number) => {
        setExpandedBooking(expandedBooking === bookingId ? null : bookingId);
    };

    // Group bookings by date
    const groupedBookings = bookings.reduce((acc, booking) => {
        if (!acc[booking.date]) {
            acc[booking.date] = [];
        }
        acc[booking.date].push(booking);
        return acc;
    }, {} as Record<string, Booking[]>);

    // Sort dates
    const sortedDates = Object.keys(groupedBookings).sort((a, b) =>
        new Date(a).getTime() - new Date(b).getTime()
    );

    return (
        <ProtectedRoute>
            <div className="max-[769px]:hidden flex min-h-screen bg-white text-black">
                <DefaultSideMenu />
                <div className="w-full">
                    <DefaultHeader />

                    <div className="p-8 pt-0 space-y-8 overflow-y-auto max-h-[calc(100vh-64px)]">
                        {/* Header Section */}
                        <div className="flex justify-between items-center border-b border-black/15 py-8">
                            <div className="space-y-2">
                                <h1 className="font-bold text-3xl text-gray-900">All Bookings</h1>
                                <p className="text-gray-600">View and manage all your customer bookings</p>
                            </div>

                            {/* Filter and New Booking Button */}
                            <div className="flex items-center justify-end gap-3">
                                <button className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                                    Filter
                                </button>
                                <button className="px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors">
                                    + New Booking
                                </button>
                            </div>
                        </div>



                        {/* Bookings grouped by date */}
                        {sortedDates.map((date) => (
                            <div key={date} className="space-y-4">
                                {/* Date Header */}
                                <h2 className="text-xl font-semibold text-gray-800">{date}</h2>

                                {/* Bookings List for this date */}
                                <div className="space-y-4">
                                    {groupedBookings[date].map((booking) => (
                                        <div
                                            key={booking.id}
                                            className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-md transition-all duration-200"
                                        >
                                            {/* Compact View */}
                                            <div
                                                onClick={() => toggleExpand(booking.id)}
                                                className="p-4 cursor-pointer"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-4 flex-1">
                                                        {/* Time */}
                                                        <div className="text-center min-w-[80px]">
                                                            <p className="text-2xl font-bold text-gray-900">{booking.time.split(" ")[0]}</p>
                                                            <p className="text-xs text-gray-500">{booking.time.split(" ")[1]}</p>
                                                        </div>

                                                        {/* Divider */}
                                                        <div className="w-px h-12 bg-gray-200"></div>

                                                        {/* Booking Info */}
                                                        <div className="flex-1">
                                                            <div className="flex items-center gap-2 mb-1">
                                                                <h3 className="font-semibold text-gray-900">{booking.customerName}</h3>
                                                                <div className="relative">
                                                                    <select
                                                                        value={booking.status}
                                                                        onChange={(e) => {
                                                                            e.stopPropagation();
                                                                            handleStatusChange(booking.id, e.target.value);
                                                                        }}
                                                                        onClick={(e) => e.stopPropagation()}
                                                                        className={`px-3 py-1 pr-7 text-xs font-semibold rounded-md cursor-pointer appearance-none outline-none border-0 transition-all ${getStatusColor(booking.status)} hover:opacity-80`}
                                                                        style={{
                                                                            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3E%3Cpath stroke='%236B7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3E%3C/svg%3E")`,
                                                                            backgroundPosition: 'right 0.25rem center',
                                                                            backgroundRepeat: 'no-repeat',
                                                                            backgroundSize: '1.25rem 1.25rem'
                                                                        }}
                                                                    >
                                                                        <option value="pending">Pending</option>
                                                                        <option value="confirmed">Confirmed</option>
                                                                        <option value="completed">Completed</option>
                                                                        <option value="cancelled">Cancelled</option>
                                                                    </select>
                                                                </div>
                                                            </div>
                                                            <p className="text-sm text-gray-600">{booking.service}</p>
                                                        </div>

                                                        {/* Price */}
                                                        <div className="text-right">
                                                            <p className="text-xl font-bold text-gray-900">{booking.price}</p>
                                                        </div>

                                                        {/* Expand Icon */}
                                                        <div className="ml-4">
                                                            <svg
                                                                className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${expandedBooking === booking.id ? "rotate-180" : ""}`}
                                                                fill="none"
                                                                stroke="currentColor"
                                                                viewBox="0 0 24 24"
                                                            >
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                            </svg>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Expanded View */}
                                            {expandedBooking === booking.id && (
                                                <div className="border-t border-gray-200 bg-gray-50 p-6 space-y-6">
                                                    {/* Customer Details */}
                                                    <div>
                                                        <h4 className="text-sm font-semibold text-gray-900 mb-3">Customer Details</h4>
                                                        <div className="grid grid-cols-2 gap-4">
                                                            <div>
                                                                <p className="text-xs text-gray-500 mb-1">Email</p>
                                                                <p className="text-sm text-gray-900">{booking.customerEmail}</p>
                                                            </div>
                                                            <div>
                                                                <p className="text-xs text-gray-500 mb-1">Phone</p>
                                                                <p className="text-sm text-gray-900">{booking.customerPhone}</p>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Booking Information */}
                                                    <div>
                                                        <h4 className="text-sm font-semibold text-gray-900 mb-3">Booking Information</h4>
                                                        <div className="grid grid-cols-2 gap-4">
                                                            <div>
                                                                <p className="text-xs text-gray-500 mb-1">Payment Status</p>
                                                                <span className={`inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-md ${getPaymentStatusColor(booking.paymentStatus)}`}>
                                                                    {booking.paymentStatus === "partially_paid" ? "Partially Paid" : booking.paymentStatus.charAt(0).toUpperCase() + booking.paymentStatus.slice(1)}
                                                                </span>
                                                            </div>
                                                            <div>
                                                                <p className="text-xs text-gray-500 mb-1">Booking Placed Date</p>
                                                                <p className="text-sm text-gray-900">{booking.bookingPlacedDate}</p>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Notes */}
                                                    {booking.notes && (
                                                        <div>
                                                            <h4 className="text-sm font-semibold text-gray-900 mb-2">Notes</h4>
                                                            <p className="text-sm text-gray-600 bg-white p-3 rounded-lg">{booking.notes}</p>
                                                        </div>
                                                    )}

                                                    {/* Action Buttons */}
                                                    <div className="flex items-center gap-3 pt-2">
                                                        <button className="px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors">
                                                            Edit Booking
                                                        </button>
                                                        <button className="px-4 py-2 text-sm border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                                                            Send Reminder
                                                        </button>
                                                        <button className="px-4 py-2 text-sm border border-red-300 text-red-600 rounded-lg hover:bg-red-50 transition-colors ml-auto">
                                                            Cancel Booking
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </ProtectedRoute>
    );
}