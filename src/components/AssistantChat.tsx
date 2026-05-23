import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, Sparkles, Loader2, MessageSquare, ArrowRight, ShoppingCart } from 'lucide-react';
import { ChatMessage, Product } from '../types';
import { PRODUCTS } from '../data';

interface AssistantChatProps {
  onAddProductToCart: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
}

export default function AssistantChat({ onAddProductToCart, onSelectProduct }: AssistantChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: '**Namaste!** 🙏 Welcome to the eMall India Shopping Room.\n\nI am your companion **eMall AI Guide**, powered by Gemini 3.5. Tell me what you are looking for today, ask about specific item details, or query for gift suggestions!\n\n*Try searching for things like "suggest a brass decoration", "wellness items", or "is there a smart watch?"*',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputMsg, setInputMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Dynamic Suggestion Chips
  const SUGGESTIONS = [
    "Suggest a traditional Indian housewarming gift",
    "Show me fine sound gadgets under ₹4000",
    "What are the benefits of the Copper Bottle?",
    "Active promo discount codes"
  ];

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMessage: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMsg('');
    setIsLoading(true);

    try {
      // Package last 6 history turns for context
      const historyContext = messages.slice(-6).map(m => ({
        sender: m.sender,
        text: m.text
      }));

      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          history: historyContext
        })
      });

      const data = await response.json();
      
      const botMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: data.reply || "I am sorry, I couldn't reach the eMall servers. Let's continue browsing our standard catalogue!",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, botMessage]);
    } catch (err) {
      console.error(err);
      const errorMessage: ChatMessage = {
        id: `err-${Date.now()}`,
        sender: 'assistant',
        text: "**Namaste!** I experienced a transient network interruption, but our traditional catalog continues to be loaded in the app! Please feel free to search for items above or ask for wellness bottles.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // Safe and beautiful regex markdown parser to render headings, bolding, lists, and linebreaks
  const parseMarkdownHtml = (text: string) => {
    // Escape unsafe HTML
    let processed = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Handle bolding: **text**
    processed = processed.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-gray-900">$1</strong>');
    
    // Handle italic formatting: *text*
    processed = processed.replace(/\*(.*?)\*/g, '<em class="italic text-gray-700">$1</em>');

    // Handle custom header styles
    processed = processed.replace(/^### (.*?)$/gm, '<h3 class="text-md font-semibold text-emerald-900 mt-3 mb-1">$1</h3>');
    processed = processed.replace(/^## (.*?)$/gm, '<h2 class="text-lg font-bold text-emerald-900 mt-4 mb-2">$1</h2>');

    // Handle bullet points
    processed = processed.replace(/^\s*[\s\-\*]\s(.*?)$/gm, '<li class="ml-4 list-disc text-sm text-gray-700 my-1">$1</li>');

    // Handle line breakers properly
    processed = processed.replace(/\n/g, '<br />');

    return { __html: processed };
  };

  // Smart catalog matcher based on terms to offer quick custom purchase action buttons directly below Assistant response!
  const getMentionedProducts = (text: string): Product[] => {
    const textLower = text.toLowerCase();
    return PRODUCTS.filter(p => {
      const titleMatches = p.title.toLowerCase().split(' ').some(word => word.length > 3 && textLower.includes(word));
      const idMatches = textLower.includes(p.id.toLowerCase());
      const categoryMatches = textLower.includes(p.category.toLowerCase().split(' & ')[0]);
      return titleMatches || idMatches || categoryMatches;
    }).slice(0, 2); // Show maximum 2 items to avoid overload
  };

  return (
    <div className="flex flex-col h-[580px] bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-xs">
      {/* Bot Assistant Header */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-950 px-6 py-4 flex items-center justify-between text-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center border border-white/20 shadow-xs">
            <Bot className="w-5 h-5 text-emerald-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-sm tracking-wide">eMall AI Guide</h3>
              <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/20 text-[10px] px-2 py-0.5 rounded-full font-mono flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5" /> LIVE
              </span>
            </div>
            <p className="text-xs text-emerald-200/80">Intelligent WooCommerce Companion</p>
          </div>
        </div>
        <div className="text-right hidden sm:block">
          <p className="text-[10px] text-emerald-300 font-mono">MODEL</p>
          <p className="text-xs font-mono font-medium text-white/90">gemini-3.5-flash</p>
        </div>
      </div>

      {/* Messages Stage */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50 space-y-4">
        {messages.map((m) => {
          const mentioned = m.sender === 'assistant' ? getMentionedProducts(m.text) : [];
          return (
            <div
              key={m.id}
              className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              {/* Message Bubble */}
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-xs ${
                  m.sender === 'user'
                    ? 'bg-emerald-800 text-white rounded-br-none'
                    : 'bg-white text-gray-800 border border-gray-150 rounded-bl-none'
                }`}
              >
                <div 
                  className="prose prose-sm leading-relaxed"
                  dangerouslySetInnerHTML={parseMarkdownHtml(m.text)}
                />
                
                <span className={`block text-[10px] mt-1.5 transition-colors ${
                  m.sender === 'user' ? 'text-emerald-200/70 text-right' : 'text-gray-400'
                }`}>
                  {m.timestamp}
                </span>
                
                {/* Embedded quick product helper cards if bot mentions catalogue items */}
                {m.sender === 'assistant' && mentioned.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-gray-100 space-y-3">
                    <p className="text-xs font-semibold text-emerald-950 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-yellow-500" /> Mentioned Store Products:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {mentioned.map(prod => (
                        <div key={prod.id} className="bg-slate-50/80 hover:bg-slate-50 border border-gray-150 rounded-xl p-2.5 flex flex-col justify-between transition-colors">
                          <div>
                            <div className="flex gap-2 items-start">
                              <img src={prod.imageUrl} alt={prod.title} className="w-10 h-10 rounded-md object-cover border border-gray-200 flex-shrink-0" />
                              <div className="min-w-0">
                                <h4 className="text-xs font-semibold line-clamp-1 text-gray-950 hover:underline cursor-pointer" onClick={() => onSelectProduct(prod)}>
                                  {prod.title}
                                </h4>
                                <p className="text-xs font-mono text-emerald-800 font-bold mt-0.5">₹{prod.price}</p>
                              </div>
                            </div>
                          </div>
                          
                          <div className="mt-2.5 flex gap-1.5">
                            <button
                              onClick={() => onSelectProduct(prod)}
                              className="flex-1 text-[10px] bg-white border border-gray-250 text-gray-700 py-1 px-1.5 rounded-lg font-medium hover:bg-gray-50 flex items-center justify-center gap-1"
                            >
                              Details
                            </button>
                            <button
                              onClick={() => onAddProductToCart(prod)}
                              className="flex-1 text-[10px] bg-emerald-800 text-white py-1 px-1.5 rounded-lg font-medium hover:bg-emerald-900 flex items-center justify-center gap-1"
                            >
                              <ShoppingCart className="w-2.5 h-2.5" /> Buy
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 flex-shrink-0 animate-pulse">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-none px-4 py-3 shadow-xs max-w-sm flex items-center gap-2">
              <Loader2 className="w-4 h-4 text-emerald-800 animate-spin" />
              <span className="text-xs text-gray-500 font-medium">eMall AI is checking inventory...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Chips Panel */}
      <div className="bg-white px-4 py-2 border-t border-gray-100 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none no-scrollbar">
        <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider flex-shrink-0">Quick Ask:</span>
        {SUGGESTIONS.map((s, index) => (
          <button
            key={index}
            onClick={() => handleSend(s)}
            disabled={isLoading}
            className="text-xs bg-slate-100 hover:bg-emerald-50 hover:text-emerald-900 hover:border-emerald-250 text-gray-600 px-3 py-1.5 rounded-full border border-gray-200 transition-all font-medium disabled:opacity-50 flex items-center gap-1"
          >
            {s} <ArrowRight className="w-2.5 h-2.5 text-gray-400" />
          </button>
        ))}
      </div>

      {/* Input Tray */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(inputMsg);
        }}
        className="bg-white px-4 py-3.5 border-t border-gray-150 flex items-center gap-2"
      >
        <input
          type="text"
          value={inputMsg}
          onChange={(e) => setInputMsg(e.target.value)}
          placeholder="Ask eMall Guide about products, coupons, materials..."
          disabled={isLoading}
          className="flex-1 bg-slate-50 border border-gray-200 focus:border-emerald-800 focus:bg-white focus:outline-hidden rounded-xl px-4 py-2.5 text-sm transition-all placeholder:text-gray-400 text-gray-800"
        />
        <button
          type="submit"
          disabled={isLoading || !inputMsg.trim()}
          className="bg-emerald-800 hover:bg-emerald-900 disabled:bg-gray-200 text-white disabled:text-gray-400 w-11 h-11 rounded-xl flex items-center justify-center transition-colors shadow-sm focus:outline-hidden"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
