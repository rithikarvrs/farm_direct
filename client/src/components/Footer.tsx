import React from 'react';
import { Link } from 'react-router-dom';
import { Sprout, Mail, MapPin, Phone } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-forest/10 bg-forest text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2 font-display text-xl font-bold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sage text-forest">
              <Sprout className="h-5 w-5" />
            </span>
            <span>
              Uzhavan<span className="text-harvest">Hub</span>
            </span>
          </div>
          <p className="mt-3 text-sm text-mint/80">
            One Platform. Every Farming Need. Evolved from Farm Direct to unite farmers, buyers, equipment owners, and urban gardeners.
          </p>
        </div>

        <div>
          <h4 className="mb-3 text-sm font-bold uppercase tracking-wider text-harvest">Platform</h4>
          <ul className="space-y-2 text-sm text-white/80">
            <li><Link to="/marketplace" className="hover:text-mint">Direct Marketplace</Link></li>
            <li><Link to="/equipment" className="hover:text-mint">Equipment Rental</Link></li>
            <li><Link to="/community-garden" className="hover:text-mint">Community Gardens</Link></li>
            <li><Link to="/seed-exchange" className="hover:text-mint">Seed Exchange</Link></li>
            <li><Link to="/disease-detection" className="hover:text-mint">AI Crop Detection</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-sm font-bold uppercase tracking-wider text-harvest">Resources</h4>
          <ul className="space-y-2 text-sm text-white/80">
            <li><Link to="/weather" className="hover:text-mint">Weather & Alerts</Link></li>
            <li><Link to="/market-prices" className="hover:text-mint">Market Prices</Link></li>
            <li><Link to="/schemes" className="hover:text-mint">Govt. Schemes</Link></li>
            <li><Link to="/forum" className="hover:text-mint">Farmer Forum</Link></li>
            <li><Link to="/about" className="hover:text-mint">About, FAQ & Support</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-sm font-bold uppercase tracking-wider text-harvest">Contact</h4>
          <ul className="space-y-2.5 text-sm text-white/80">
            <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-sage" /> Coimbatore, Tamil Nadu, India</li>
            <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-sage" /> support@uzhavanhub.in</li>
            <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-sage" /> +91 98400 00001 (Demo)</li>
          </ul>
          <div className="mt-4 flex gap-3 text-xs text-white/60">
            <Link to="/terms" className="hover:text-white">Terms</Link>
            <span>·</span>
            <Link to="/privacy" className="hover:text-white">Privacy</Link>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-xs text-white/60">
        © {new Date().getFullYear()} UzhavanHub · Collaborative Smart Agriculture Project (Originally inspired by FarmDirect by Rithika).
      </div>
    </footer>
  );
}
