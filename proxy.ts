import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Routes that are accessible to everyone
const PUBLIC_ROUTES = [
    '/',
];

// Routes that are under development and should be blocked
const BLOCKED_ROUTES = [
    '/dashboard',
    '/auth',
];

// API routes that should not be blocked
const API_ROUTES = [
    '/api',
];

export default function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // Allow API routes
    if (API_ROUTES.some(route => pathname.startsWith(route))) {
        return NextResponse.next();
    }

    // Allow public routes
    if (PUBLIC_ROUTES.some(route => pathname === route)) {
        return NextResponse.next();
    }

    // Block incomplete routes
    if (BLOCKED_ROUTES.some(route => pathname.startsWith(route))) {
        // Redirect to home page with a message
        const url = request.nextUrl.clone();
        url.pathname = '/';
        return NextResponse.redirect(url);
    }

    // Allow all other routes by default
    return NextResponse.next();
}

// Configure which routes the middleware runs on
export const config = {
    matcher: [
        /*
         * Match all request paths except:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         * - public files (images, icons, etc.)
         */
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
    ],
};
