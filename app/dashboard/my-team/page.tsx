"use client";

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Loader from "@/shared/components/loaders/Loader";

interface User {
    id: string;
    name: string;
    email: string;
    profileImage: string;
    role: string | null;
    permissions: string[];
    status: "active" | "inactive";
}

interface Role {
    id: string;
    name: string;
    description: string;
    permissions: string[];
    userCount: number;
}

function MyTeamContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [activeTab, setActiveTab] = useState<"users" | "roles">("users");
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isCreateRoleModalOpen, setIsCreateRoleModalOpen] = useState(false);
    const [isEditRoleModalOpen, setIsEditRoleModalOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<Role | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all");

    // Set active tab from URL parameter
    useEffect(() => {
        const tab = searchParams.get('tab');
        if (tab === 'roles' || tab === 'users') {
            setActiveTab(tab);
        }
    }, [searchParams]);

    // Demo users data
    const [users, setUsers] = useState<User[]>([
        {
            id: "1",
            name: "John Anderson",
            email: "john.anderson@company.com",
            profileImage: "https://i.pravatar.cc/150?img=12",
            role: "Admin",
            permissions: ["All Access"],
            status: "active",
        },
        {
            id: "2",
            name: "Sarah Williams",
            email: "sarah.williams@company.com",
            profileImage: "https://i.pravatar.cc/150?img=5",
            role: "Manager",
            permissions: ["View Reports", "Manage Users", "Edit Content"],
            status: "active",
        },
        {
            id: "3",
            name: "Michael Chen",
            email: "michael.chen@company.com",
            profileImage: "https://i.pravatar.cc/150?img=33",
            role: "Editor",
            permissions: ["View Reports", "Edit Content"],
            status: "active",
        },
        {
            id: "4",
            name: "Emma Thompson",
            email: "emma.thompson@company.com",
            profileImage: "https://i.pravatar.cc/150?img=9",
            role: null,
            permissions: ["View Reports"],
            status: "inactive",
        },
        {
            id: "5",
            name: "David Martinez",
            email: "david.martinez@company.com",
            profileImage: "https://i.pravatar.cc/150?img=51",
            role: "Viewer",
            permissions: ["View Reports", "View Analytics"],
            status: "active",
        },
    ]);

    // Demo roles data
    const [roles, setRoles] = useState<Role[]>([
        {
            id: "1",
            name: "Admin",
            description: "Full system access with all permissions",
            permissions: ["All Access"],
            userCount: 1,
        },
        {
            id: "2",
            name: "Manager",
            description: "Manage users and view reports",
            permissions: ["View Reports", "Manage Users", "Edit Content"],
            userCount: 1,
        },
        {
            id: "3",
            name: "Editor",
            description: "Edit content and view reports",
            permissions: ["View Reports", "Edit Content"],
            userCount: 1,
        },
        {
            id: "4",
            name: "Viewer",
            description: "Read-only access to reports and analytics",
            permissions: ["View Reports", "View Analytics"],
            userCount: 1,
        },
    ]);

    // Create user form state
    const [newUser, setNewUser] = useState({
        name: "",
        email: "",
        role: "",
        permissions: [] as string[],
    });

    // Create/Edit role form state
    const [roleForm, setRoleForm] = useState({
        name: "",
        description: "",
        permissions: [] as string[],
    });

    const availableRoles = roles.map(role => role.name);
    const availablePermissions = [
        "All Access",
        "View Reports",
        "Manage Users",
        "Edit Content",
        "View Analytics",
        "Manage Billing",
        "Manage Settings",
    ];

    const filteredUsers = users.filter((user) => {
        const matchesSearch =
            user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            user.email.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = filterStatus === "all" || user.status === filterStatus;
        return matchesSearch && matchesStatus;
    });

    const handleCreateUser = () => {
        const user: User = {
            id: (users.length + 1).toString(),
            name: newUser.name,
            email: newUser.email,
            profileImage: `https://i.pravatar.cc/150?img=${Math.floor(Math.random() * 70)}`,
            role: newUser.role || null,
            permissions: newUser.permissions,
            status: "active",
        };
        setUsers([...users, user]);
        setIsCreateModalOpen(false);
        setNewUser({ name: "", email: "", role: "", permissions: [] });
    };

    const toggleUserStatus = (userId: string) => {
        setUsers(
            users.map((user) =>
                user.id === userId
                    ? { ...user, status: user.status === "active" ? "inactive" : "active" }
                    : user
            )
        );
    };

    const togglePermission = (permission: string) => {
        setNewUser({
            ...newUser,
            permissions: newUser.permissions.includes(permission)
                ? newUser.permissions.filter((p) => p !== permission)
                : [...newUser.permissions, permission],
        });
    };

    const toggleRolePermission = (permission: string) => {
        setRoleForm({
            ...roleForm,
            permissions: roleForm.permissions.includes(permission)
                ? roleForm.permissions.filter((p) => p !== permission)
                : [...roleForm.permissions, permission],
        });
    };

    const handleCreateRole = () => {
        const role: Role = {
            id: (roles.length + 1).toString(),
            name: roleForm.name,
            description: roleForm.description,
            permissions: roleForm.permissions,
            userCount: 0,
        };
        setRoles([...roles, role]);
        setIsCreateRoleModalOpen(false);
        setRoleForm({ name: "", description: "", permissions: [] });
    };

    const handleEditRole = (role: Role) => {
        setEditingRole(role);
        setRoleForm({
            name: role.name,
            description: role.description,
            permissions: role.permissions,
        });
        setIsEditRoleModalOpen(true);
    };

    const handleUpdateRole = () => {
        if (editingRole) {
            setRoles(
                roles.map((role) =>
                    role.id === editingRole.id
                        ? { ...role, name: roleForm.name, description: roleForm.description, permissions: roleForm.permissions }
                        : role
                )
            );
            setIsEditRoleModalOpen(false);
            setEditingRole(null);
            setRoleForm({ name: "", description: "", permissions: [] });
        }
    };

    const handleDeleteRole = (roleId: string) => {
        if (confirm("Are you sure you want to delete this role?")) {
            setRoles(roles.filter((role) => role.id !== roleId));
        }
    };

    return (
        <DashboardLayout>
            <div className="p-6">
                {/* Header */}
                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-gray-900 mb-1">My Team</h1>
                    <p className="text-sm text-gray-600">Manage your team members and their permissions</p>
                </div>

                {/* Tabs */}
                <div className="mb-6">
                    <div className="border-b border-gray-200">
                        <div className="flex gap-6">
                            <button
                                onClick={() => setActiveTab("users")}
                                className={`pb-3 text-sm font-medium transition-colors relative ${activeTab === "users"
                                    ? "text-blue-600"
                                    : "text-gray-600 hover:text-gray-900"
                                    }`}
                            >
                                Users
                                {activeTab === "users" && (
                                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600"></div>
                                )}
                            </button>
                            <button
                                onClick={() => setActiveTab("roles")}
                                className={`pb-3 text-sm font-medium transition-colors relative ${activeTab === "roles"
                                    ? "text-blue-600"
                                    : "text-gray-600 hover:text-gray-900"
                                    }`}
                            >
                                Roles & Permissions
                                {activeTab === "roles" && (
                                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600"></div>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Users Tab Content */}
                {activeTab === "users" && (
                    <>
                        {/* Stats Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                            <div className="bg-white border border-gray-200 rounded-lg p-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-xs text-gray-600 mb-1">Total Users</p>
                                        <p className="text-2xl font-bold text-gray-900">{users.length}</p>
                                    </div>
                                    <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                                        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                        </svg>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white border border-gray-200 rounded-lg p-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-xs text-gray-600 mb-1">Active Users</p>
                                        <p className="text-2xl font-bold text-gray-900">
                                            {users.filter((u) => u.status === "active").length}
                                        </p>
                                    </div>
                                    <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                                        <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white border border-gray-200 rounded-lg p-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-xs text-gray-600 mb-1">Inactive Users</p>
                                        <p className="text-2xl font-bold text-gray-900">
                                            {users.filter((u) => u.status === "inactive").length}
                                        </p>
                                    </div>
                                    <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                                        </svg>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Filters and Actions */}
                        <div className="bg-white border border-gray-200 rounded-lg p-4 mb-4">
                            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                                <div className="flex flex-col md:flex-row gap-3 flex-1 w-full md:w-auto">
                                    {/* Search */}
                                    <div className="relative flex-1 max-w-md">
                                        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                        </svg>
                                        <input
                                            type="text"
                                            placeholder="Search by name or email..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        />
                                    </div>

                                    {/* Status Filter */}
                                    <div className="flex gap-2 bg-gray-100 p-1 rounded-lg">
                                        <button
                                            onClick={() => setFilterStatus("all")}
                                            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors ${filterStatus === "all"
                                                ? "bg-white text-gray-900 shadow-sm"
                                                : "text-gray-600 hover:text-gray-900"
                                                }`}
                                        >
                                            All
                                        </button>
                                        <button
                                            onClick={() => setFilterStatus("active")}
                                            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors ${filterStatus === "active"
                                                ? "bg-white text-gray-900 shadow-sm"
                                                : "text-gray-600 hover:text-gray-900"
                                                }`}
                                        >
                                            Active
                                        </button>
                                        <button
                                            onClick={() => setFilterStatus("inactive")}
                                            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors ${filterStatus === "inactive"
                                                ? "bg-white text-gray-900 shadow-sm"
                                                : "text-gray-600 hover:text-gray-900"
                                                }`}
                                        >
                                            Inactive
                                        </button>
                                    </div>
                                </div>

                                {/* Add User Button */}
                                <button
                                    onClick={() => router.push("/dashboard/my-team/add-user")}
                                    className="w-full md:w-auto px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                    </svg>
                                    Add New User
                                </button>
                            </div>
                        </div>

                        {/* Users List */}
                        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b border-gray-200 bg-gray-50">
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                                User
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                                Role
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                                Permissions
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                                Status
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {filteredUsers.map((user) => (
                                            <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <img
                                                            src={user.profileImage}
                                                            alt={user.name}
                                                            className="w-10 h-10 rounded-full object-cover"
                                                        />
                                                        <div>
                                                            <p className="text-sm font-medium text-gray-900">{user.name}</p>
                                                            <p className="text-xs text-gray-500">{user.email}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    {user.role ? (
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                                            {user.role}
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs text-gray-400">No role</span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-wrap gap-1">
                                                        {user.permissions.slice(0, 2).map((permission, idx) => (
                                                            <span
                                                                key={idx}
                                                                className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700"
                                                            >
                                                                {permission}
                                                            </span>
                                                        ))}
                                                        {user.permissions.length > 2 && (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">
                                                                +{user.permissions.length - 2} more
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span
                                                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${user.status === "active"
                                                            ? "bg-green-100 text-green-800"
                                                            : "bg-gray-100 text-gray-800"
                                                            }`}
                                                    >
                                                        {user.status === "active" ? "Active" : "Inactive"}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            onClick={() => toggleUserStatus(user.id)}
                                                            className="p-1.5 text-gray-400 hover:text-blue-600 transition-colors"
                                                            title={user.status === "active" ? "Deactivate" : "Activate"}
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                                                            </svg>
                                                        </button>
                                                        <button className="p-1.5 text-gray-400 hover:text-blue-600 transition-colors" title="Edit">
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                            </svg>
                                                        </button>
                                                        <button className="p-1.5 text-gray-400 hover:text-red-600 transition-colors" title="Delete">
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {filteredUsers.length === 0 && (
                                <div className="text-center py-12">
                                    <svg className="mx-auto w-12 h-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                                    </svg>
                                    <p className="text-sm text-gray-600">No users found</p>
                                </div>
                            )}
                        </div>
                    </>
                )}

                {/* Roles Tab Content */}
                {activeTab === "roles" && (
                    <>
                        {/* Stats Cards for Roles */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                            <div className="bg-white border border-gray-200 rounded-lg p-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-xs text-gray-600 mb-1">Total Roles</p>
                                        <p className="text-2xl font-bold text-gray-900">{roles.length}</p>
                                    </div>
                                    <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center">
                                        <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                        </svg>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white border border-gray-200 rounded-lg p-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-xs text-gray-600 mb-1">Total Permissions</p>
                                        <p className="text-2xl font-bold text-gray-900">{availablePermissions.length}</p>
                                    </div>
                                    <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                                        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                        </svg>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white border border-gray-200 rounded-lg p-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-xs text-gray-600 mb-1">Assigned Users</p>
                                        <p className="text-2xl font-bold text-gray-900">
                                            {roles.reduce((acc, role) => acc + role.userCount, 0)}
                                        </p>
                                    </div>
                                    <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                                        <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                        </svg>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Actions Bar */}
                        <div className="bg-white border border-gray-200 rounded-lg p-4 mb-4">
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-gray-600">
                                    Manage roles and their associated permissions
                                </p>
                                <button
                                    onClick={() => router.push("/dashboard/my-team/add-role")}
                                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                    </svg>
                                    Create New Role
                                </button>
                            </div>
                        </div>

                        {/* Roles List */}
                        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b border-gray-200 bg-gray-50">
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                                Role Name
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                                Description
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                                Permissions
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                                Users
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {roles.map((role) => (
                                            <tr key={role.id} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                                                            <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                                            </svg>
                                                        </div>
                                                        <span className="text-sm font-medium text-gray-900">{role.name}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <p className="text-sm text-gray-600 max-w-xs">{role.description}</p>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-wrap gap-1">
                                                        {role.permissions.slice(0, 3).map((permission, idx) => (
                                                            <span
                                                                key={idx}
                                                                className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800"
                                                            >
                                                                {permission}
                                                            </span>
                                                        ))}
                                                        {role.permissions.length > 3 && (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">
                                                                +{role.permissions.length - 3} more
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                                        {role.userCount} {role.userCount === 1 ? "user" : "users"}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            onClick={() => handleEditRole(role)}
                                                            className="p-1.5 text-gray-400 hover:text-blue-600 transition-colors"
                                                            title="Edit Role"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                            </svg>

                                                            {/* Create Role Modal */}
                                                            {isCreateRoleModalOpen && (
                                                                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 bg-opacity-50">
                                                                    <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                                                                        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
                                                                            <h2 className="text-lg font-semibold text-gray-900">Create New Role</h2>
                                                                            <button
                                                                                onClick={() => setIsCreateRoleModalOpen(false)}
                                                                                className="text-gray-400 hover:text-gray-600 transition-colors"
                                                                            >
                                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                                                </svg>
                                                                            </button>
                                                                        </div>

                                                                        <div className="p-6 space-y-5">
                                                                            {/* Role Name */}
                                                                            <div>
                                                                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                                                                    Role Name <span className="text-red-500">*</span>
                                                                                </label>
                                                                                <input
                                                                                    type="text"
                                                                                    value={roleForm.name}
                                                                                    onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                                                                                    placeholder="e.g., Content Manager"
                                                                                    className="w-full text-black px-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                                                                />
                                                                            </div>

                                                                            {/* Description */}
                                                                            <div>
                                                                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                                                                    Description
                                                                                </label>
                                                                                <textarea
                                                                                    value={roleForm.description}
                                                                                    onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                                                                                    placeholder="Brief description of this role"
                                                                                    rows={3}
                                                                                    className="w-full text-black px-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                                                                                />
                                                                            </div>

                                                                            {/* Permissions */}
                                                                            <div>
                                                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                                                    Permissions <span className="text-red-500">*</span>
                                                                                </label>
                                                                                <div className="border border-gray-200 rounded-lg p-4 space-y-2 max-h-64 overflow-y-auto">
                                                                                    {availablePermissions.map((permission) => (
                                                                                        <label
                                                                                            key={permission}
                                                                                            className="flex items-center gap-3 p-2 rounded hover:bg-gray-50 cursor-pointer"
                                                                                        >
                                                                                            <input
                                                                                                type="checkbox"
                                                                                                checked={roleForm.permissions.includes(permission)}
                                                                                                onChange={() => toggleRolePermission(permission)}
                                                                                                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                                                                            />
                                                                                            <span className="text-sm text-gray-700">{permission}</span>
                                                                                        </label>
                                                                                    ))}
                                                                                </div>
                                                                            </div>
                                                                        </div>

                                                                        <div className="sticky bottom-0 bg-gray-50 px-6 py-4 flex gap-3 justify-end border-t border-gray-200">
                                                                            <button
                                                                                onClick={() => setIsCreateRoleModalOpen(false)}
                                                                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                                                                            >
                                                                                Cancel
                                                                            </button>
                                                                            <button
                                                                                onClick={handleCreateRole}
                                                                                disabled={!roleForm.name || roleForm.permissions.length === 0}
                                                                                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                                            >
                                                                                Create Role
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {/* Edit Role Modal */}
                                                            {isEditRoleModalOpen && editingRole && (
                                                                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 bg-opacity-50">
                                                                    <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                                                                        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
                                                                            <h2 className="text-lg font-semibold text-gray-900">Edit Role: {editingRole.name}</h2>
                                                                            <button
                                                                                onClick={() => {
                                                                                    setIsEditRoleModalOpen(false);
                                                                                    setEditingRole(null);
                                                                                    setRoleForm({ name: "", description: "", permissions: [] });
                                                                                }}
                                                                                className="text-gray-400 hover:text-gray-600 transition-colors"
                                                                            >
                                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                                                </svg>
                                                                            </button>
                                                                        </div>

                                                                        <div className="p-6 space-y-5">
                                                                            {/* Role Name */}
                                                                            <div>
                                                                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                                                                    Role Name <span className="text-red-500">*</span>
                                                                                </label>
                                                                                <input
                                                                                    type="text"
                                                                                    value={roleForm.name}
                                                                                    onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                                                                                    placeholder="e.g., Content Manager"
                                                                                    className="w-full text-black px-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                                                                />
                                                                            </div>

                                                                            {/* Description */}
                                                                            <div>
                                                                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                                                                    Description
                                                                                </label>
                                                                                <textarea
                                                                                    value={roleForm.description}
                                                                                    onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                                                                                    placeholder="Brief description of this role"
                                                                                    rows={3}
                                                                                    className="w-full text-black px-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                                                                                />
                                                                            </div>

                                                                            {/* Permissions */}
                                                                            <div>
                                                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                                                    Permissions <span className="text-red-500">*</span>
                                                                                </label>
                                                                                <div className="border border-gray-200 rounded-lg p-4 space-y-2 max-h-64 overflow-y-auto">
                                                                                    {availablePermissions.map((permission) => (
                                                                                        <label
                                                                                            key={permission}
                                                                                            className="flex items-center gap-3 p-2 rounded hover:bg-gray-50 cursor-pointer"
                                                                                        >
                                                                                            <input
                                                                                                type="checkbox"
                                                                                                checked={roleForm.permissions.includes(permission)}
                                                                                                onChange={() => toggleRolePermission(permission)}
                                                                                                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                                                                            />
                                                                                            <span className="text-sm text-gray-700">{permission}</span>
                                                                                        </label>
                                                                                    ))}
                                                                                </div>
                                                                            </div>

                                                                            {/* Users with this role info */}
                                                                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                                                                <div className="flex items-start gap-3">
                                                                                    <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                                    </svg>
                                                                                    <div>
                                                                                        <p className="text-sm font-medium text-blue-900">
                                                                                            This role is currently assigned to {editingRole.userCount} {editingRole.userCount === 1 ? "user" : "users"}
                                                                                        </p>
                                                                                        <p className="text-xs text-blue-700 mt-1">
                                                                                            Changes to permissions will affect all users with this role
                                                                                        </p>
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        </div>

                                                                        <div className="sticky bottom-0 bg-gray-50 px-6 py-4 flex gap-3 justify-end border-t border-gray-200">
                                                                            <button
                                                                                onClick={() => {
                                                                                    setIsEditRoleModalOpen(false);
                                                                                    setEditingRole(null);
                                                                                    setRoleForm({ name: "", description: "", permissions: [] });
                                                                                }}
                                                                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                                                                            >
                                                                                Cancel
                                                                            </button>
                                                                            <button
                                                                                onClick={handleUpdateRole}
                                                                                disabled={!roleForm.name || roleForm.permissions.length === 0}
                                                                                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                                            >
                                                                                Save Changes
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteRole(role.id)}
                                                            className="p-1.5 text-gray-400 hover:text-red-600 transition-colors"
                                                            title="Delete Role"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {roles.length === 0 && (
                                <div className="text-center py-12">
                                    <svg className="mx-auto w-12 h-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                    </svg>
                                    <p className="text-sm text-gray-600">No roles found</p>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>

            {/* Create User Modal */}
            {isCreateModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 bg-opacity-50">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-gray-900">Add New User</h2>
                            <button
                                onClick={() => setIsCreateModalOpen(false)}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="p-6 space-y-5">
                            {/* Name Input */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Full Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={newUser.name}
                                    onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                                    placeholder="Enter full name"
                                    className="w-full text-black px-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            {/* Email Input */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Email Address <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="email"
                                    value={newUser.email}
                                    onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                                    placeholder="email@example.com"
                                    className="w-full text-black px-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            {/* Role Selection */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Role
                                </label>
                                <select
                                    value={newUser.role}
                                    onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                                    className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                >
                                    <option value="">Select a role</option>
                                    {availableRoles.map((role) => (
                                        <option key={role} value={role}>
                                            {role}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Permissions */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Permissions
                                </label>
                                <div className="border border-gray-200 rounded-lg p-4 space-y-2 max-h-64 overflow-y-auto">
                                    {availablePermissions.map((permission) => (
                                        <label
                                            key={permission}
                                            className="flex items-center gap-3 p-2 rounded hover:bg-gray-50 cursor-pointer"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={newUser.permissions.includes(permission)}
                                                onChange={() => togglePermission(permission)}
                                                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                            />
                                            <span className="text-sm text-gray-700">{permission}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="sticky bottom-0 bg-gray-50 px-6 py-4 flex gap-3 justify-end border-t border-gray-200">
                            <button
                                onClick={() => setIsCreateModalOpen(false)}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleCreateUser}
                                disabled={!newUser.name || !newUser.email}
                                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Create User
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}

export default function MyTeamPage() {
  return (
    <Suspense fallback={<Loader />}>
      <MyTeamContent />
    </Suspense>
  );
}
