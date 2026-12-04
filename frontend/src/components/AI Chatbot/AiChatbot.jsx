import React, { useState, useRef, useEffect } from "react";
import { Bot, X, StepForward, LoaderPinwheel } from "lucide-react";
import OpenAI from "openai";
import ReactMarkdown from "react-markdown";

const SYSTEM_PROMPT =
  "Your name is Invy. You are a friendly, helpful chatbot that guides users to use the Invoicy platform: " +
  "1) Sign up/login, 2) Complete profile setup, 3) Create invoice manually OR using 'Create with AI'. " +
  "Keep answers short (max 3-4 sentences) and easy. " +
  "Use plain, simple formatting. Avoid headings and tables.";

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: import.meta.env.VITE_API_KEY,
  dangerouslyAllowBrowser: true,
});

// Styles for markdown elements (Tailwind preflight removes default list/paragraph styles)
const markdownComponents = {
  p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
  ol: ({ children }) => (
    <ol className="list-decimal ms-4 mb-2 space-y-1">{children}</ol>
  ),
  ul: ({ children }) => (
    <ul className="list-disc ms-4 mb-2 space-y-1">{children}</ul>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold">{children}</strong>
  ),
  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="underline text-[#8a0194]"
    >
      {children}
    </a>
  ),
};

const AiChatbot = () => {
  const [openChat, setOpenChat] = useState(false);
  const [userMessage, setUserMessage] = useState("");
  const [messages, setMessages] = useState([
    { sender: "ai", text: "Hi 👋, how can I help you today?" },
  ]);
  const [loading, setLoading] = useState(false);

  const chatEndRef = useRef(null);

  // Auto scroll to bottom whenever messages or loading state change
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const prompt = userMessage.trim();
    if (!prompt || loading) return;

    // Build history (includes the new message) BEFORE state updates.
    // Skip the initial greeting and keep only the last 10 messages to save tokens.
    const history = [...messages, { sender: "user", text: prompt }]
      .slice(1)
      .slice(-10)
      .map((m) => ({
        role: m.sender === "ai" ? "assistant" : "user",
        content: m.text,
      }));

    // Show the user message in the chat
    setMessages((prev) => [...prev, { sender: "user", text: prompt }]);
    setUserMessage("");
    setLoading(true);

    try {
      const response = await client.chat.completions.create({
        model: "nvidia/nemotron-3-ultra-550b-a55b:free",
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...history],
      });

      const aiReply =
        response.choices?.[0]?.message?.content?.trim() ||
        "Sorry, I couldn't come up with a reply. Please try again.";

      setMessages((prev) => [...prev, { sender: "ai", text: aiReply }]);
    } catch (error) {
      console.error("AI Error:", error);
      setMessages((prev) => [
        ...prev,
        { sender: "ai", text: "Sorry, something went wrong. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Chat Window */}
      {openChat && (
        <div className="w-80 h-96 bg-white flex flex-col border border-neutral-300 rounded-lg shadow-lg mb-3 overflow-hidden">
          {/* Header */}
          <div className="p-3 flex items-center justify-between border-b bg-gray-100">
            <h2 className="text-sm font-semibold text-neutral-700">
              Support Assistant
            </h2>
            <X
              size={18}
              className="cursor-pointer text-neutral-600 hover:text-red-500"
              onClick={() => setOpenChat(false)}
            />
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto px-3 py-2 space-y-3 bg-gray-50">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`flex w-full ${
                  msg.sender === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`px-3 py-2 text-sm rounded-lg shadow max-w-[85%] break-words ${
                    msg.sender === "user"
                      ? "bg-[#8a0194] text-white"
                      : "bg-white border border-neutral-300 text-neutral-800"
                  }`}
                >
                  {msg.sender === "ai" ? (
                    <ReactMarkdown components={markdownComponents}>
                      {msg.text}
                    </ReactMarkdown>
                  ) : (
                    msg.text
                  )}
                </div>
              </div>
            ))}

            {/* AI is typing... */}
            {loading && (
              <div className="flex items-center gap-2 text-neutral-400">
                <LoaderPinwheel className="animate-spin" size={18} />
                <span className="text-xs">Invy is typing...</span>
              </div>
            )}

            <div ref={chatEndRef}></div>
          </div>

          {/* Input Area */}
          <form onSubmit={handleSubmit} className="p-3 border-t bg-white">
            <div className="relative w-full">
              <input
                type="text"
                name="message"
                value={userMessage}
                onChange={(e) => setUserMessage(e.target.value)}
                className="w-full pr-10 px-4 py-2 bg-gray-50 text-sm border border-neutral-300 rounded-lg focus:outline-none"
                placeholder="Type a message..."
              />
              <button
                type="submit"
                disabled={loading || !userMessage.trim()}
                className="absolute top-1/2 -translate-y-1/2 right-2 p-1.5 rounded-lg bg-[#8a0194] hover:bg-[#a800b7] transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <StepForward className="text-white" size={18} />
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Floating Button */}
      <button
        onClick={() => setOpenChat((prev) => !prev)}
        className="bg-[#8a0194] p-3 rounded-full shadow-md border border-white cursor-pointer hover:bg-[#a800b7] transition-all duration-300 hover:rotate-180"
      >
        <Bot className="text-white" size={30} />
      </button>
    </div>
  );
};

export default AiChatbot;
