import { Link, Outlet, useLocation } from "react-router";
import { Phone, Mail, MapPin, Menu, X } from "lucide-react";
import { useState } from "react";
import { Button } from "./ui/button";

export function Layout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { path: "/", label: "Domov" },
    { path: "/sluzby", label: "Služby" },
    { path: "/o-nas", label: "O nás" },
    { path: "/kontakt", label: "Kontakt" },
  ];

  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top bar */}
      <div className="bg-[#0ea5e9] text-white py-2 px-4">
        <div className="container mx-auto flex flex-wrap justify-between items-center text-sm gap-2">
          <div className="flex items-center gap-4 flex-wrap">
            <a href="tel:+421123456789" className="flex items-center gap-2 hover:opacity-80">
              <Phone className="size-4" />
              <span>+421 123 456 789</span>
            </a>
            <a href="mailto:info@zirkon.sk" className="flex items-center gap-2 hover:opacity-80">
              <Mail className="size-4" />
              <span>info@zirkon.sk</span>
            </a>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="size-4" />
            <span>Moldava nad Bodvou, Slovensko</span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-20">
            <Link to="/" className="flex items-center gap-2">
              <div className="size-12 bg-gradient-to-br from-[#0ea5e9] to-[#06b6d4] rounded-lg flex items-center justify-center">
                <span className="text-white text-2xl font-bold">Z</span>
              </div>
              <span className="text-2xl font-bold text-gray-900">Zirkon</span>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-8">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`transition-colors ${
                    isActive(item.path)
                      ? "text-[#0ea5e9]"
                      : "text-gray-700 hover:text-[#0ea5e9]"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <Button asChild className="bg-[#0ea5e9] hover:bg-[#0284c7]">
                <Link to="/kontakt">Objednať sa</Link>
              </Button>
            </nav>

            {/* Mobile menu button */}
            <button
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
            </button>
          </div>

          {/* Mobile Navigation */}
          {mobileMenuOpen && (
            <nav className="md:hidden py-4 border-t">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block py-2 transition-colors ${
                    isActive(item.path)
                      ? "text-[#0ea5e9]"
                      : "text-gray-700 hover:text-[#0ea5e9]"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <Button asChild className="w-full mt-4 bg-[#0ea5e9] hover:bg-[#0284c7]">
                <Link to="/kontakt" onClick={() => setMobileMenuOpen(false)}>
                  Objednať sa
                </Link>
              </Button>
            </nav>
          )}
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-white">
        <div className="container mx-auto px-4 py-12">
          <div className="grid md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="size-10 bg-gradient-to-br from-[#0ea5e9] to-[#06b6d4] rounded-lg flex items-center justify-center">
                  <span className="text-white text-xl font-bold">Z</span>
                </div>
                <span className="text-xl font-bold">Zirkon</span>
              </div>
              <p className="text-gray-400">
                Vaša zubná klinika pre kompletnú starostlivosť o zuby a úsmev.
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Rýchle odkazy</h3>
              <ul className="space-y-2">
                {navItems.map((item) => (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      className="text-gray-400 hover:text-white transition-colors"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Kontakt</h3>
              <ul className="space-y-2 text-gray-400">
                <li className="flex items-start gap-2">
                  <MapPin className="size-5 mt-0.5 flex-shrink-0" />
                  <span>Hlavná 123, 045 01 Moldava nad Bodvou</span>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="size-5 flex-shrink-0" />
                  <a href="tel:+421123456789" className="hover:text-white">
                    +421 123 456 789
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="size-5 flex-shrink-0" />
                  <a href="mailto:info@zirkon.sk" className="hover:text-white">
                    info@zirkon.sk
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2026 Zirkon. Všetky práva vyhradené.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}