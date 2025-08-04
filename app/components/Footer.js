'use client'

import { ChefHat, Heart, Mail, Twitter, Instagram, Facebook, Github } from 'lucide-react'
import Link from 'next/link'

export default function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Section */}
          <div className="md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <ChefHat className="w-8 h-8 text-emerald-400" />
              <span className="text-2xl font-bold text-white">Mealy</span>
            </div>
            <p className="text-gray-300 mb-6 max-w-md">
              Your personal meal planning assistant. Create delicious, healthy meal plans tailored to your preferences and dietary needs.
            </p>
            <div className="flex items-center space-x-4">
              <a
                href="mailto:support@mealy.app"
                className="text-gray-300 hover:text-emerald-400 transition-colors"
                title="Contact Support"
              >
                <Mail className="w-5 h-5" />
              </a>
              <a
                href="https://twitter.com/mealyapp"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-300 hover:text-emerald-400 transition-colors"
                title="Follow us on Twitter"
              >
                <Twitter className="w-5 h-5" />
              </a>
              <a
                href="https://instagram.com/mealyapp"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-300 hover:text-emerald-400 transition-colors"
                title="Follow us on Instagram"
              >
                <Instagram className="w-5 h-5" />
              </a>
              <a
                href="https://facebook.com/mealyapp"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-300 hover:text-emerald-400 transition-colors"
                title="Follow us on Facebook"
              >
                <Facebook className="w-5 h-5" />
              </a>
              <a
                href="https://github.com/mealyapp"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-300 hover:text-emerald-400 transition-colors"
                title="View on GitHub"
              >
                <Github className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/dashboard" className="text-gray-300 hover:text-emerald-400 transition-colors">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link href="/meal-plans" className="text-gray-300 hover:text-emerald-400 transition-colors">
                  Meal Plans
                </Link>
              </li>
              <li>
                <Link href="/grocery-lists" className="text-gray-300 hover:text-emerald-400 transition-colors">
                  Grocery Lists
                </Link>
              </li>
              <li>
                <Link href="/recipes" className="text-gray-300 hover:text-emerald-400 transition-colors">
                  Recipes
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Support</h3>
            <ul className="space-y-2">
              <li>
                <a href="/help" className="text-gray-300 hover:text-emerald-400 transition-colors">
                  Help Center
                </a>
              </li>
              <li>
                <a href="/contact" className="text-gray-300 hover:text-emerald-400 transition-colors">
                  Contact Us
                </a>
              </li>
              <li>
                <a href="/feedback" className="text-gray-300 hover:text-emerald-400 transition-colors">
                  Send Feedback
                </a>
              </li>
              <li>
                <a href="/privacy" className="text-gray-300 hover:text-emerald-400 transition-colors">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="/terms" className="text-gray-300 hover:text-emerald-400 transition-colors">
                  Terms of Service
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-gray-800 mt-8 pt-8 flex flex-col md:flex-row justify-between items-center">
          <p className="text-gray-400 text-sm">
            © {currentYear} Mealy. Made with <Heart className="w-4 h-4 inline text-red-500" /> for food lovers.
          </p>
        </div>
      </div>
    </footer>
  )
} 