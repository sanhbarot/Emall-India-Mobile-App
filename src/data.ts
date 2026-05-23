import { Product } from './types';

export const CATEGORIES = [
  'All',
  'Electronics & Gadgets',
  'Kitchen & Home Essentials',
  'Traditional Crafts & Decor',
  'Heritage Handloom'
];

export const PRODUCTS: Product[] = [
  {
    id: 'em-001',
    title: 'eMall Premium Pure Copper Water Bottle (950ml)',
    price: 899,
    rating: 4.8,
    reviewCount: 342,
    imageUrl: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=600&q=80',
    description: 'Artisanal leak-proof pure copper water bottle crafted by heritage metalsmiths. Known for ancient wellness benefits, improved hydration and antioxidant properties. Comes with a handcrafted jute carrying pouch.',
    stock: 45,
    category: 'Kitchen & Home Essentials',
    specifications: {
      'Material': '99.9% Pure Copper',
      'Capacity': '950 ml',
      'Design': 'Hammered Antique Finish',
      'Leak-proof': 'Yes, silicone threaded seal'
    },
    isFeatured: true
  },
  {
    id: 'em-002',
    title: 'AcousticPro India Active Noise Cancelling Earbuds',
    price: 3499,
    rating: 4.6,
    reviewCount: 215,
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
    description: 'Immersive ANC true wireless earphones designed for clear calling in busy environments. Built with powerful 13mm dynamic drivers tuned for deep bass, ultra-low latency gaming mode, and comfortable secure-fit silicon stems.',
    stock: 28,
    category: 'Electronics & Gadgets',
    specifications: {
      'Connectivity': 'Bluetooth 5.3',
      'Playtime': 'Up to 30 hours with case',
      'Waterproof': 'IPX5 Sweat-resistant',
      'ANC Depth': '32dB background cancelation'
    },
    isFeatured: true
  },
  {
    id: 'em-003',
    title: 'Handcrafted Antique Brass Dhoop & Incense Burner',
    price: 1249,
    rating: 4.9,
    reviewCount: 189,
    imageUrl: 'https://images.unsplash.com/photo-1612196808214-b8e1d6145a8c?auto=format&fit=crop&w=600&q=80',
    description: 'An elegant brass incense holder featuring classic filigree carvings that project magical shadows. Handcrafted in Moradabad, Uttar Pradesh, perfect for traditional Indian homes, wellness sanctuaries, or festive puja settings.',
    stock: 18,
    category: 'Traditional Crafts & Decor',
    specifications: {
      'Material': 'Solid Brass, Lacquer Finished',
      'Weight': '450g',
      'Dimensions': '4.5 x 4.5 x 6 inches',
      'Origin': 'Moradabad, India'
    },
    isFeatured: true
  },
  {
    id: 'em-004',
    title: 'Luxe Wear Handwoven Pure Pashmina Silk Shawl',
    price: 4999,
    rating: 4.9,
    reviewCount: 96,
    imageUrl: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=600&q=80',
    description: 'Stunning premium winter shawl handcrafted in Kashmir. Features complex floral hand-embroidery along the margins, blended with Grade-A Pashmina wool and organic silk for a lightweight yet deeply insulating drape.',
    stock: 12,
    category: 'Heritage Handloom',
    specifications: {
      'Fabric Blend': '70% Pashmina Wool, 30% Mulberry Silk',
      'Pattern': 'Kashmiri Sozni Border Handwork',
      'Dimensions': '2 meters x 1 meter',
      'Care': 'Strictly Dry Clean Only'
    }
  },
  {
    id: 'em-005',
    title: 'SmartFit Bharat Watch with AMOLED Display',
    price: 2799,
    rating: 4.5,
    reviewCount: 512,
    imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80',
    description: 'Next-gen smart lifestyle companion containing Bluetooth phone calling, SpO2 tracker, optical heart monitor, and over 120 custom Indian sports profiles. Gorgeous 1.78" AMOLED always-on screen with dual premium metal strap options.',
    stock: 75,
    category: 'Electronics & Gadgets',
    specifications: {
      'Display': '1.78" AMOLED Resolution 368x448',
      'Battery Life': 'Up to 7-10 Days standby',
      'Calling Support': 'In-built speaker & clear mic',
      'App Support': 'eMall Fit companion app (iOS/Android)'
    }
  },
  {
    id: 'em-006',
    title: 'Traditional Hand-painted Terracotta Tea Set (6 Mugs)',
    price: 649,
    rating: 4.7,
    reviewCount: 228,
    imageUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80',
    description: 'An echo of Indian street tea stalls! Elegant organic clay kulhad mugs painted meticulously by rural artisans from Jaipur. Fully food-safe glazed interiors retain original earthy aroma with convenient thermal insulation.',
    stock: 22,
    category: 'Traditional Crafts & Decor',
    specifications: {
      'Material': 'Natural Terracotta',
      'Quantity': '6 Hand-painted Mugs',
      'Capacity': '150 ml per mug',
      'Cleaning': 'Gentle mild soap hand-wash'
    }
  },
  {
    id: 'em-007',
    title: 'PowerCore Premium 20,000mAh Power Bank (22.5W)',
    price: 1499,
    rating: 4.4,
    reviewCount: 689,
    imageUrl: 'https://images.unsplash.com/photo-1609592424109-dd9892f1b17c?auto=format&fit=crop&w=600&q=80',
    description: 'Super-compact backup power with fast charge output capabilities. Rest assured during power interruptions with multi-port adaptive charging technology tailored for Indian smartphones, tablets, and lightweight smart accessories.',
    stock: 110,
    category: 'Electronics & Gadgets',
    specifications: {
      'Capacity': '20,000 mAh Li-Polymer',
      'Max Output': '22.5W Super Charge',
      'Ports': '2x USB-A Out, 1x USB-C Power Delivery'
    }
  },
  {
    id: 'em-008',
    title: 'Royal Handcrafted Rosewood Desktop Organizer',
    price: 1150,
    rating: 4.7,
    reviewCount: 104,
    imageUrl: 'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=600&q=80',
    description: 'Elevate your workspace with a premium desk organizer handcarved in Saharanpur. Incorporates three compartments, a dedicated smartphone groove, dynamic watch pillow, and elegant slots for fine writing pens.',
    stock: 15,
    category: 'Traditional Crafts & Decor',
    specifications: {
      'Material': 'Premium Seasoned Sheesham Wood',
      'Dimensions': '10.5 x 6.5 x 4 inches',
      'Polishing': 'Natural eco-friendly lacquer finish',
      'Features': 'Anti-scratch felt base buttons'
    }
  },
  {
    id: 'em-009',
    title: 'Classic Handcrafted Copper Masala Spice Dabba',
    price: 1899,
    rating: 4.9,
    reviewCount: 147,
    imageUrl: 'https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=600&q=80',
    description: 'Upgrade your culinary workflow with an antique-looking copper masala container. Houses seven internal modular small brass bowls and a dedicated brass spice spoon for efficient everyday preparation. A true legacy heirloom.',
    stock: 19,
    category: 'Kitchen & Home Essentials',
    specifications: {
      'Outer Coating': 'High-purity spun copper',
      'Inner Compartments': '7 Brass bowls + 1 Brass spoon',
      'Diameter': '8.5 inches',
      'Aritisan Hub': 'Thatheras of Jandiala Guru, Punjab'
    }
  }
];

export const COUPONS = [
  { code: 'EMALLFIRST', discountPercent: 15, minPurchase: 500, description: '15% Off for your introductory purchase (Orders above ₹500)' },
  { code: 'INDIA2026', discountPercent: 20, minPurchase: 2000, description: 'Premium 20% Off for orders ₹2000 or more' },
  { code: 'FESTIVE10', discountPercent: 10, minPurchase: 300, description: '10% Flat discount on any order above ₹300' }
];
