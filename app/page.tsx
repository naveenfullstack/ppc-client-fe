"use client";

import { useState, useEffect } from "react";

export default function Home() {
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      setIsSubmitted(true);
      setTimeout(() => {
        setEmail("");
        setIsSubmitted(false);
      }, 3000);
    }
  };

  const features = [
    { icon: "🌐", title: "Website Development", desc: "Build stunning websites easily" },
    { icon: "🛒", title: "E-Commerce", desc: "Complete online store solution" },
    { icon: "💰", title: "Finance Manager", desc: "Track expenses and revenue" },
    { icon: "whatsapp", title: "Multiple WhatsApp", desc: "Manage multiple accounts" },
    { icon: "📞", title: "Foreign Numbers", desc: "Get international numbers for calls & messages" },
    { icon: "📧", title: "Email & More", desc: "Business email and tools" },
  ];

  return (
    <div className="min-h-screen md:h-screen bg-gradient-to-br from-[#f0f9ff] via-[#e0f2fe] to-[#dbeafe] relative overflow-y-auto md:overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-400 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-cyan-400 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-blue-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-4000"></div>
      </div>

      {/* Grid pattern overlay */}
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS1vcGFjaXR5PSIwLjAzIiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-40"></div>

      <div className="relative z-10 h-full flex flex-col max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Logo */}
        <div className={`flex items-center justify-center mb-6 transition-all duration-1000 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10'}`}>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-[#8b5cf6] to-[#c084fc] rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg">
              P
            </div>
            <span className="text-2xl font-bold text-gray-800">Pepcut</span>
          </div>
        </div>

        {/* Main content */}
        <div className="text-center max-w-6xl mx-auto flex-1 flex flex-col justify-center">
          {/* Badge */}
          <div className="flex justify-center mb-6">
            <div className={`inline-flex items-center space-x-2 bg-[#3b82f6]/10 backdrop-blur-sm border border-[#3b82f6]/30 rounded-full px-4 py-1.5 transition-all duration-1000 delay-200 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10'}`}>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#3b82f6] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#3b82f6]"></span>
              </span>
              <span className="text-sm text-[#1d4ed8] font-semibold">Finding apps</span>
            </div>
          </div>

          {/* Heading */}
          <h1 className={`text-4xl sm:text-5xl lg:text-6xl font-bold mb-4 transition-all duration-1000 delay-300 leading-tight ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10'}`}>
            <span className="text-gray-900">Create your business</span>
            <br />
            <span className="bg-gradient-to-r from-[#3b82f6] via-[#2563eb] to-[#1d4ed8] bg-clip-text text-transparent">
              How they'll love.
            </span>
          </h1>

          {/* Description Message */}
          <p className={`text-sm sm:text-base text-gray-600 mb-6 max-w-2xl mx-auto leading-relaxed transition-all duration-1000 delay-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10'}`}>
            We're launching soon! Drop your email below and be the first to know when we go live.
            Get early access to exclusive features and special launch offers. 🎉
          </p>

          {/* Email signup form */}
          <div className={`max-w-2xl mx-auto mb-6 transition-all duration-1000 delay-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10'}`}>
            <form onSubmit={handleSubmit} className="relative">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full pl-5 pr-28 py-3 rounded-full bg-white/95 backdrop-blur-sm border border-gray-200 text-sm text-gray-700 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent transition-all shadow-md"
                required
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 px-6 py-1.5 bg-[#3b82f6] text-white rounded-full font-semibold hover:bg-[#2563eb] hover:shadow-lg transition-all duration-300 text-sm"
              >
                Notify Me
              </button>
            </form>
            {isSubmitted && (
              <p className="mt-2 text-green-600 text-sm animate-fade-in text-center">
                ✓ Thank you! We'll notify you when we launch.
              </p>
            )}
          </div>

          {/* Popular tags */}
          <div className={`hidden sm:flex justify-center items-center gap-3 mb-10 text-sm transition-all duration-1000 delay-800 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10'}`}>
            <span className="text-gray-600">Popular:</span>
            <a href="#" className="text-[#3b82f6] hover:text-[#2563eb] hover:underline transition-colors">E-Commerce</a>
            <span className="text-gray-400">•</span>
            <a href="#" className="text-[#3b82f6] hover:text-[#2563eb] hover:underline transition-colors">Website Development</a>
            <span className="text-gray-400">•</span>
            <a href="#" className="text-[#3b82f6] hover:text-[#2563eb] hover:underline transition-colors">AI Solutions</a>
          </div>

          {/* Features grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className={`group bg-white/80 backdrop-blur-md border border-blue-100 rounded-xl p-5 hover:bg-white hover:border-blue-300 hover:shadow-xl transition-all duration-300 hover:scale-105 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}
                style={{ transitionDelay: `${800 + index * 100}ms` }}
              >
                <div className="text-3xl mb-3 group-hover:scale-110 transition-transform duration-300 flex justify-center">
                  {feature.icon === "whatsapp" ? (
                    <svg className="w-8 h-8" viewBox="0 0 24 24" fill="#25D366">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                    </svg>
                  ) : (
                    feature.icon
                  )}
                </div>
                <h3 className="text-sm font-bold text-gray-800 mb-1.5">
                  {feature.title}
                </h3>
                <p className="text-gray-600 text-xs leading-relaxed">
                  {feature.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Stats */}
          <div className={`flex justify-center items-center gap-12 mb-4 transition-all duration-1000 delay-1000 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <div className="text-center">
              <div className="text-3xl font-bold text-gray-900 mb-0.5">100+</div>
              <div className="text-gray-600 text-xs font-medium">Features</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-gray-900 mb-0.5">24/7</div>
              <div className="text-gray-600 text-xs font-medium">Support</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-gray-900 mb-0.5">99.9%</div>
              <div className="text-gray-600 text-xs font-medium">Uptime</div>
            </div>
          </div>

          {/* Footer */}
          <div className={`text-gray-500 text-xs transition-all duration-1000 delay-1200 ${mounted ? 'opacity-100' : 'opacity-0'}`}>
            <p>Building something amazing. Stay tuned! 🚀</p>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes blob {
          0%, 100% {
            transform: translate(0px, 0px) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        @keyframes fade-in {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        .animate-fade-in {
          animation: fade-in 0.5s ease-in;
        }
      `}</style>
    </div>
  );
}
