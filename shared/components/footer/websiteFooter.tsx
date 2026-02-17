"use client";

export default function Footer() {
    return (
        <footer className="bg-gray-900 text-gray-400 py-4 px-4" role="contentinfo">
            <div className="max-w-6xl mx-auto">
                <div className="flex flex-col sm:flex-row justify-between items-center">
                    <div className="flex items-center space-x-2 mb-4 sm:mb-0">
                        <img src="/images/logo/logo-white.svg" alt="Pepcut - Business Platform" className="h-8 w-auto" width="120" height="32" />
                    </div>
                    <p className="text-xs">© 2026 Pepcut - A product of <a href="https://fitwin.co" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:mouse-pointer">Fitwin</a>.</p>
                    <div className="flex space-x-4 mt-4 sm:mt-0">
                        <a href="https://www.linkedin.com/company/pepcut" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors" aria-label="Follow Pepcut on LinkedIn">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" /></svg>
                        </a>
                    </div>
                </div>
            </div>
        </footer>
    );
}