export default function Navbar() {
  const links = [
    { label: "Home", href: "#" },
    { label: "Projects", href: "#projects" },
    { label: "Residences", href: "#residences" },
    { label: "Contact", href: "#contact" },
  ];

  return (
    <header className="fixed inset-x-0 top-0 z-50 mix-blend-difference">
      <nav className="relative flex items-center px-6 py-5 md:px-10">
        <a
          href="#"
          className="text-lg tracking-wide text-white"
          style={{ fontFamily: "var(--font-display, serif)" }}
        >
          Aerie
        </a>
        <ul className="absolute left-1/2 flex -translate-x-1/2 items-center gap-6 md:gap-10">
          {links.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                className="text-[11px] font-medium uppercase tracking-[0.22em] text-white/60 transition-colors duration-300 hover:text-white"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
