export interface Product {
  id: string;
  title: string;
  price: number; // in INR ₹
  rating: number;
  reviewCount: number;
  imageUrl: string;
  description: string;
  stock: number;
  category: string;
  specifications: Record<string, string>;
  isFeatured?: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Order {
  id: string;
  items: CartItem[];
  total: number;
  discount: number;
  finalAmount: number;
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  paymentMethod: string;
  status: 'Received' | 'Processing' | 'Shipped' | 'Out for Delivery' | 'Delivered';
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}
