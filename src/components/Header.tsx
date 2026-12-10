import { Button } from "@/components/ui/button";
import { Shield, Menu, X } from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const scrollToSection = (sectionId: string) => {
    setMobileOpen(false);
    if (location.pathname !== "/") {
      navigate("/", { state: { scrollTo: sectionId } });
    } else {
      const el = document.getElementById(sectionId);
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const pageLinks = [
    { label: "Call Screening", to: "/live-call-screening" },
    { label: "Voice Notes", to: "/voice-note-verification" },
    { label: "Dashboard", to: "/dashboard" },
  ];

  const navItems = [
    { label: "Features", id: "features" },
    { label: "Use Cases", id: "use-cases" },
    { label: "How It Works", id: "how-it-works" },
    { label: "Security", id: "security" },
    { label: "Pricing", id: "pricing" },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <Shield className="w-8 h-8 text-primary group-hover:animate-pulse" />
            <span className="text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent">
              Auditr
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-6">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => scrollToSection(item.id)}
                className="text-foreground/80 hover:text-primary transition-colors bg-transparent border-none cursor-pointer text-sm font-medium"
              >
                {item.label}
              </button>
            ))}
            {pageLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                aria-current={location.pathname === link.to ? "page" : undefined}
                className={`transition-colors text-sm font-medium ${location.pathname === link.to ? "text-primary" : "text-foreground/80 hover:text-primary"}`}
              >
                {link.label}
              </Link>
            ))}
            <Link to="/api-docs" className="text-foreground/80 hover:text-primary transition-colors text-sm font-medium">
              API
            </Link>
          </nav>

          <div className="flex items-center gap-4">
            <Button variant="default" className="hidden sm:inline-flex" onClick={() => navigate("/dashboard")}>
              Start Analysis
            </Button>

            {/* Mobile hamburger */}
            <button
              className="lg:hidden text-foreground"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <nav className="lg:hidden mt-4 pb-4 border-t border-border pt-4 space-y-3">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => scrollToSection(item.id)}
                className="block w-full text-left text-foreground/80 hover:text-primary transition-colors py-2 bg-transparent border-none cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            {pageLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="block text-foreground/80 hover:text-primary transition-colors py-2"
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <Link
              to="/api-docs"
              className="block text-foreground/80 hover:text-primary transition-colors py-2"
              onClick={() => setMobileOpen(false)}
            >
              API
            </Link>
            <Button
              variant="default"
              className="w-full justify-center"
              onClick={() => { navigate("/dashboard"); setMobileOpen(false); }}
            >
              Start Analysis
            </Button>
          </nav>
        )}
      </div>
    </header>
  );
};

export default Header;
