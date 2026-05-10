import { Link, useLocation } from "wouter";
import { useState } from "react";
import { useGetMe, useLogout, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, BarChart2, LogOut, ChevronDown, Menu, X, GraduationCap } from "lucide-react";

export default function Navbar() {
  const { data: user } = useGetMe({ query: { queryKey: getGetMeQueryKey() } });
  const logout = useLogout();
  const queryClient = useQueryClient();
  const [location] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        setDropdownOpen(false);
      },
    });
  };

  const navLinks = [
    { href: "/", label: "الرئيسية" },
    { href: "/simulator", label: "محاكي التداول" },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-[#1e2329] bg-[#0b0e11]/95 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex h-14 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-[#f0b90b]">
              <GraduationCap className="h-4 w-4 text-[#0b0e11]" />
            </div>
            <span className="font-bold text-white text-sm">
              CryptoLearn <span className="text-[#f0b90b]">PRO</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                  location === l.href
                    ? "text-[#f0b90b] bg-[#f0b90b]/10"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          {/* Auth */}
          <div className="flex items-center gap-2">
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-2 rounded px-2 py-1 hover:bg-white/5 transition-colors"
                  data-testid="button-user-menu"
                >
                  {user.picture ? (
                    <img src={user.picture} alt={user.name} className="h-7 w-7 rounded-full" />
                  ) : (
                    <div className="h-7 w-7 rounded-full bg-[#f0b90b] flex items-center justify-center text-xs font-bold text-black">
                      {user.name?.[0]}
                    </div>
                  )}
                  <span className="hidden md:block text-sm text-white max-w-[120px] truncate">{user.name}</span>
                  <ChevronDown className="h-3 w-3 text-gray-400" />
                </button>
                {dropdownOpen && (
                  <div className="absolute left-0 mt-1 w-48 rounded border border-[#2b3139] bg-[#1e2329] shadow-lg py-1 z-50">
                    <div className="px-3 py-2 border-b border-[#2b3139]">
                      <p className="text-xs text-gray-400 truncate">{user.email}</p>
                    </div>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:bg-white/5 hover:text-white transition-colors"
                      data-testid="button-logout"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      تسجيل الخروج
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <a
                href="/api/auth/google"
                className="flex items-center gap-2 rounded bg-[#f0b90b] px-3 py-1.5 text-xs font-bold text-black hover:bg-[#d4a017] transition-colors"
                data-testid="link-google-login"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24">
                  <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                تسجيل الدخول
              </a>
            )}
            <button className="md:hidden p-1 text-gray-400" onClick={() => setMenuOpen(!menuOpen)}>
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden border-t border-[#1e2329] py-2 space-y-1">
            {navLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="block px-3 py-2 rounded text-sm text-gray-300 hover:text-white hover:bg-white/5"
              >
                {l.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}
