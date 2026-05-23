import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { PRODUCTS, COUPONS } from "./src/data.ts";
import { Product } from "./src/types.ts";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Helper function to map WooCommerce products to our clean Product interface
function mapWooProduct(wooProd: any): Product {
  const price = parseFloat(wooProd.price || "0") || parseFloat(wooProd.regular_price || "0") || 999;
  const rating = parseFloat(wooProd.average_rating || "4.5") || 4.5;
  const reviewCount = wooProd.rating_count || Math.floor(10 + Math.random() * 40);
  const imageUrl = (wooProd.images && wooProd.images[0] && wooProd.images[0].src) || "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=600";
  
  // Format description by stripping HTML tags
  const rawDesc = wooProd.description || wooProd.short_description || "Premium handcrafted product synchronized directly from our partner WooCommerce catalog.";
  const description = rawDesc.replace(/<\/?[^>]+(>|$)/g, "").trim().slice(0, 240) + (rawDesc.length > 240 ? "..." : "");

  const stock = wooProd.stock_quantity !== null && wooProd.stock_quantity !== undefined 
    ? wooProd.stock_quantity 
    : (wooProd.stock_status === 'instock' ? 25 : 0);

  const category = (wooProd.categories && wooProd.categories[0] && wooProd.categories[0].name) || "Traditional Crafts & Decor";

  const specifications: Record<string, string> = {};
  if (Array.isArray(wooProd.attributes)) {
    wooProd.attributes.forEach((attr: any) => {
      if (attr.name && attr.options && attr.options[0]) {
        specifications[attr.name] = attr.options.join(", ");
      }
    });
  }
  
  // Backfill some high quality standard product specifications
  if (!specifications["Origin"]) specifications["Origin"] = "India Artisans Storefront";
  if (!specifications["Verification"]) specifications["Verification"] = "100% Authentic Handwork";
  if (!specifications["SKU Code"]) specifications["SKU Code"] = wooProd.sku || `WOO-ID-${wooProd.id}`;
  if (!specifications["Category Tag"]) specifications["Category Tag"] = category;

  return {
    id: String(wooProd.id),
    title: wooProd.name || "WooCommerce Catalog Handwork",
    price,
    rating,
    reviewCount,
    imageUrl,
    description,
    stock,
    category,
    specifications,
    isFeatured: wooProd.featured || false
  };
}

// 1. Expose standard credentials endpoint to let front-end auto-login if env contains keys
app.get("/api/woocommerce/default-credentials", (req, res) => {
  res.json({
    url: process.env.WOO_URL || "https://www.emallindia.in",
    hasEnvCredentials: !!(process.env.WOO_CONSUMER_KEY && process.env.WOO_CONSUMER_SECRET)
  });
});

// 2. Fetch WooCommerce products proxy
app.post("/api/woocommerce/products", async (req, res) => {
  try {
    const { url, consumerKey, consumerSecret } = req.body;
    const finalUrl = url || process.env.WOO_URL || "https://www.emallindia.in";
    const finalKey = consumerKey || process.env.WOO_CONSUMER_KEY;
    const finalSecret = consumerSecret || process.env.WOO_CONSUMER_SECRET;

    if (!finalUrl || !finalKey || !finalSecret) {
      return res.status(400).json({ error: "WooCommerce REST API url, consumer key and secret are required." });
    }

    const cleanUrl = finalUrl.replace(/\/$/, "");
    const authHeader = "Basic " + Buffer.from(`${finalKey}:${finalSecret}`).toString("base64");

    // Fetching up to 60 products for rich catalog filling
    const wooEndpoint = `${cleanUrl}/wp-json/wc/v3/products?per_page=60&status=publish`;
    console.log(`[WooCommerce Proxy] Synchronizing products from active endpoint: ${wooEndpoint}`);

    const response = await fetch(wooEndpoint, {
      headers: {
        "Authorization": authHeader,
        "Accept": "application/json"
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      return res.status(400).json({ error: `Connection handshake failed: HTTP ${response.status} - ${errorText.slice(0, 150)}` });
    }

    const rawProducts = await response.json();
    if (!Array.isArray(rawProducts)) {
      return res.status(400).json({ error: "WooCommerce API did not return an array of items." });
    }

    const mapped = rawProducts.map(mapWooProduct);
    
    // Automatically generate visual category lists
    const uniqueCats = Array.from(new Set(mapped.map(p => p.category))).filter(Boolean);
    const finalCategories = ["All", ...uniqueCats];

    return res.json({
      success: true,
      products: mapped,
      categories: finalCategories,
      count: mapped.length
    });
  } catch (error: any) {
    console.error("[WooCommerce Proxy] Error fetching products:", error);
    return res.status(500).json({ error: `Internal connection failure: ${error.message}` });
  }
});

// 3. Fetch WooCommerce users/customers proxy
app.post("/api/woocommerce/customers", async (req, res) => {
  try {
    const { url, consumerKey, consumerSecret } = req.body;
    const finalUrl = url || process.env.WOO_URL || "https://www.emallindia.in";
    const finalKey = consumerKey || process.env.WOO_CONSUMER_KEY;
    const finalSecret = consumerSecret || process.env.WOO_CONSUMER_SECRET;

    if (!finalUrl || !finalKey || !finalSecret) {
      return res.status(400).json({ error: "WooCommerce REST API credentials are required to fetch customers." });
    }

    const cleanUrl = finalUrl.replace(/\/$/, "");
    const authHeader = "Basic " + Buffer.from(`${finalKey}:${finalSecret}`).toString("base64");

    const wooEndpoint = `${cleanUrl}/wp-json/wc/v3/customers?per_page=45&role=all`;
    console.log(`[WooCommerce Proxy] Synchronizing customers from legacy REST API: ${wooEndpoint}`);

    const response = await fetch(wooEndpoint, {
      headers: {
        "Authorization": authHeader,
        "Accept": "application/json"
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      return res.status(400).json({ error: `Customers fetch failed: HTTP ${response.status} - ${errorText.slice(0, 150)}` });
    }

    const rawCustomers = await response.json();
    if (!Array.isArray(rawCustomers)) {
      return res.status(400).json({ error: "WooCommerce customers API did not return an array." });
    }

    // Map WooCommerce customers to a client friendly setup
    const mappedCustomers = rawCustomers.map((cust: any) => {
      const first = cust.first_name || "";
      const last = cust.last_name || "";
      const name = (first + " " + last).trim() || cust.username || `Woo Customer #${cust.id}`;
      const email = cust.email || "";
      const billing = cust.billing || {};
      
      const addrComponents = [
        billing.address_1,
        billing.address_2,
        billing.city,
        billing.state,
        billing.postcode,
        billing.country || "India"
      ].filter(Boolean);
      
      const address = addrComponents.length > 0 
        ? addrComponents.join(", ") 
        : "Flat 102, Shanti Vihar, Janpath, New Delhi - 110001";

      return {
        id: String(cust.id),
        name,
        email,
        address,
        phone: billing.phone || "9876543210",
        avatar: cust.avatar_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80"
      };
    });

    return res.json({
      success: true,
      customers: mappedCustomers,
      count: mappedCustomers.length
    });
  } catch (error: any) {
    console.error("[WooCommerce Proxy] Error fetching customers:", error);
    return res.status(500).json({ error: `Internal customer fetch failure: ${error.message}` });
  }
});

// Lazy initialization of Gemini SDK client to prevent startup crashes
let aiClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    aiClient = new GoogleGenAI({
      apiKey: apiKey || "MISSING_KEY",
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// System Instruction Context
const systemInstruction = `You are 'eMall AI Guide', the highly polite, friendly, and knowledgeable personal shopping assistant for eMall India (www.emallindia.in), an elite Indian WooCommerce-based online department store. 

Your goals are to:
1. Welcome users with classic Indian warmth (e.g. 'Namaste' or 'Welcome to eMall India!').
2. Assist users in finding matching items from our curated product catalog.
3. Answer detailed product queries about materials, specifications, capabilities, and pricing in Indian Rupees (₹).
4. Inform visitors about standard active coupon codes when appropriate.
5. Provide helpful recommendations to style their living spaces, desks, or improve their wellness.

Here is the official eMall India Product Catalog:
${PRODUCTS.map(p => `
* ID: [${p.id}]
  Name: ${p.title}
  Category: ${p.category}
  Price: ₹${p.price}
  Description: ${p.description}
  Rating: ${p.rating} / 5 stars (${p.reviewCount} reviews)
  Specifications: ${JSON.stringify(p.specifications)}
  Availability: ${p.stock > 0 ? `In Stock (${p.stock} units available)` : 'Out of Stock'}
`).join('\n')}

Active Storewide Promo Codes:
${COUPONS.map(c => `- Code: "${c.code}" - Receive ${c.discountPercent}% Off (Min. order value of ₹${c.minPurchase}). Details: ${c.description}`).join('\n')}

Rules for Interaction:
- Maintain an elegant, helpful, professional, and friendly tone.
- Ground ALL responses strictly to the actual catalog above. Do not suggest or hallucinate random brands or external electronics, clothing, or items.
- Always output your answers using beautifully structured, easy-to-read Markdown. Use bold lettering for product names to make lists highly scannable.
- Mention prices clearly in Rupees with the '₹' symbol.
- If a customer describes a situation (e.g. 'I need some elegant accessories for my study room' or 'I want some beautiful handcrafted gifts'), suggest 1-2 specific items from the list and highlight why they are perfect (e.g. Sheesham wood desk organizer, terracotta tea set, brass incense holder).
- Highlight the coupon codes "${COUPONS[0].code}" or "${COUPONS[1].code}" if they are looking for budget ideas or buying multiple items.
- Keep your answers highly relevant to shopping and the user's specific text. Keep it reasonably concise and clean.`;

// AI Assistant Endpoint
app.post("/api/assistant", async (req, res) => {
  try {
    const { message, history } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required." });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "") {
      // Smart Fallback Engine when Gemini API key is missing
      console.warn("GEMINI_API_KEY is not defined. Using Smart eMall Rule-Based Fallback.");
      return res.json({
        reply: generateLocalFallback(message),
        fallback: true
      });
    }

    const ai = getGenAI();
    
    // Parse conversation history for Gemini chat (format is message role string structure or chat wrapper)
    // To ensure ultimate stability, we'll feed a unified structured prompt containing the conversation history.
    let fullPrompt = `The customer is asking support query about eMall India.
Below is the recent thread history for context:
`;
    if (history && Array.isArray(history)) {
      history.forEach((h: any) => {
        const roleName = h.sender === 'user' ? 'Customer' : 'eMall AI Guide';
        fullPrompt += `${roleName}: ${h.text}\n`;
      });
    }
    fullPrompt += `Customer: ${message}\neMall AI Guide:`;

    const result = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: fullPrompt,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
      }
    });

    const reply = result.text || "I apologize, but I could not formulate a response at the moment. Please feel free to check our catalog directly!";
    return res.json({ reply, fallback: false });
  } catch (error: any) {
    console.error("Gemini API Error details:", error);
    // Graceful error recovery
    return res.status(200).json({ 
      reply: `*Namaste!* I am currently running in safety mode. I am still here to help you coordinate your eMall India orders!

Could I interest you in browsing these popular bestsellers?
1. **${PRODUCTS[0].title}** (₹${PRODUCTS[0].price}) - Natural wellness.
2. **${PRODUCTS[1].title}** (₹${PRODUCTS[1].price}) - Noise-canceling high-tech.
3. **${PRODUCTS[2].title}** (₹${PRODUCTS[2].price}) - Exquisite brass dhoop holder.

*Tip: Type "all" or search categories directly in our storefront for detailed specification sheets!*`,
      fallback: true,
      errorDetails: error.message
    });
  }
});

// Intelligent keyword matcher fallback when offline or key is missing
function generateLocalFallback(prompt: string): string {
  const query = prompt.toLowerCase();
  
  // Greeting Match
  if (query.match(/\b(hi|hello|hey|namaste|greetings)\b/)) {
    return `**Namaste!** 🙏 Welcome to the official **eMall India Companion App**. 

I am your **eMall AI Guide**. How may I assist you today? 
- Want to discover our exquisite local traditional **handicrafts**?
- Looking for **copper wellness bottles** or a premium masala container?
- Seeking fast-range wireless **earbuds** or AMOLED smartwatch gadgets?
  
Ask me anything about our products, or enter coupon codes to check discounts!`;
  }

  // Copper water bottle
  if (query.includes("copper") || query.includes("bottle") || query.includes("water") || query.includes("jug")) {
    const item = PRODUCTS[0];
    return `### eMall Crafted Pure Copper Water Bottle (950ml) 💧
The perfect solution for natural wellness and traditional water storage.
* **Price**: ₹${item.price}
* **Features**: Beautiful hammered finish, 100% pure premium leakproof copper, anti-inflammatory and antioxidant advantages.
* **Rating**: ⭐ 4.8 / 5

Would you like to add it to your shopping cart? It is fully eligible for the **EMALLFIRST** code for a 15% discount!`;
  }

  // Earbuds/Gadget Match
  if (query.includes("ear") || query.includes("head") || query.includes("music") || query.includes("audio") || query.includes("sound") || query.includes("anc")) {
    const item = PRODUCTS[1];
    return `### AcousticPro India Active Noise Cancelling Earbuds 🎧
Enjoy absolute serenity, even on highly noisy streets!
* **Price**: ₹${item.price}
* **Specs**: Bluetooth 5.3 chips, 30 hours total massive battery storage, IPX5 waterproof.
* **Rating**: ⭐ 4.6 / 5

These premium earbuds deliver robust sound and true deep bass. Perfect companion for dynamic audio!`;
  }

  // Brass incense holder
  if (query.includes("brass") || query.includes("incense") || query.includes("dhoop") || query.includes("temple") || query.includes("carv")) {
    const item = PRODUCTS[2];
    return `### Handcrafted Antique Brass Dhoop & Incense Burner 🛕
Imbue your room or workplace with spiritual ambiance.
* **Price**: ₹${item.price}
* **Heritage**: Master artisans of Moradabad, Brass Capital of India.
* **Specifications**: Solid robust brass weight (450g), lacquered forever polish.

This is a premium high-rating artifact for traditional homes!`;
  }

  // Pashmina/Apparel Match
  if (query.includes("pashmina") || query.includes("shawl") || query.includes("silk") || query.includes("cloth") || query.includes("wear")) {
    const item = PRODUCTS[3];
    return `### Luxe Wear Handwoven Pure Pashmina Silk Shawl 🧣
An exquisite heritage drape straight from the Valley of Kashmir.
* **Price**: ₹${item.price}
* **Material**: True 70% Pashmina wool elegantly weaved with 30% organic mulberry silk.
* **Workmanship**: Traditional Kashmiri Sozni handwork.

A timeless Indian winter luxury. Highly recommended for premium heritage gifting!`;
  }

  // Smart Watch Match
  if (query.includes("watch") || query.includes("amoled") || query.includes("fit") || query.includes("heart")) {
    const item = PRODUCTS[4];
    return `### SmartFit Bharat Watch with AMOLED Display ⌚
A high-tech fitness companion crafted for everyday India!
* **Price**: ₹${item.price}
* **Highlights**: 1.78" AMOLED always-on crystal display, Bluetooth handsfree call, track SpO2.
* **Rating**: ⭐ 4.5 / 5

You can check out using code **INDIA2026** to save a massive 20% on this watch right now!`;
  }

  // Clay / Terracotta Match
  if (query.includes("clay") || query.includes("terracotta") || query.includes("tea") || query.includes("cup") || query.includes("kulhad")) {
    const item = PRODUCTS[5];
    return `### Traditional Hand-painted Terracotta Tea Set (6 Mugs) ☕
Experience the authentic joy of sipping hot tea in high-quality clay mugs!
* **Price**: ₹${item.price}
* **Hub**: Created by award-winning potters of Jaipur, Rajasthan.
* **Sanitation**: Lead-free, heat insulating glaze.

Add this gorgeous set to your collection to impress your guests, or gift it to loved ones!`;
  }

  // Coupon Match
  if (query.includes("coupon") || query.includes("promo") || query.includes("discount") || query.includes("code") || query.includes("offer")) {
    return `### Active eMall India Promo Coupons 🏷️
Apply these on the checkout screen to save majorly on your order:
1. **EMALLFIRST** - 15% discount on orders above ₹500.
2. **INDIA2026** - 20% discount on orders ₹2,000 or more.
3. **FESTIVE10** - 10% instant discount on orders starting at ₹300.

Simply add products to your cart, click checkout, and input the code into the coupon box!`;
  }

  // Generic Search
  return `### eMall India Customer Support 💻
I have searched our catalog and can confidently recommend the following categories of products is available:
- **Electronics & Gadgets**: Bluetooth Earbuds, AMOLED Smartwatches, and fast Power Banks.
- **Kitchen & Home Essentials**: Double-hammered pure Copper Bottles and Brass Masala Dabbas.
- **Traditional Crafts & Decor**: Hand-carved Sheesham desk organizers, terracotta tea mugs, and Moradabad brass incense burners.
- **Heritage Handloom**: Kashmiri Pashmina wool-silk drapes.

Which style are you interested in today? Tell me what you are looking for, and I will recommend the perfect companion!`;
}

// Implement Vite Middleware & Serve Static Assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[eMall India App Server] Active on port ${PORT}`);
  });
}

startServer();
