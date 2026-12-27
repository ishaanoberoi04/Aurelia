export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="gold-text" style={{ fontFamily: 'var(--font-display)', letterSpacing: '0.28em' }}>
        The Aurelia · Fifty Floors of Noir Luxury
      </div>
      <div>588 Fifth Avenue · New York · Concierge +1 (212) 555-0198</div>
      <div>© {new Date().getFullYear()} Maison Aurelia Hospitality</div>
    </footer>
  );
}
