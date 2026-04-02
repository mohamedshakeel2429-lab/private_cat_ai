import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { useSocket } from "../context/SocketContext.tsx";
import { encryptMessage, decryptMessage } from "../lib/utils.ts";
import { Send, LogOut, Users, ShieldCheck, Circle } from "lucide-react";

interface Message {
  _id: string;
  sender: {
    username: string;
    color: string;
  };
  content: string;
  timestamp: string;
}

export default function ChatRoom() {
  const { roomId } = useParams<{ roomId: string }>();
  const { socket, isConnected } = useSocket();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const [currentUser, setCurrentUser] = useState<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("cyber_user") || "{}");
    setCurrentUser(user);

    if (!localStorage.getItem("cyber_token")) {
      navigate("/");
    }
  }, [navigate]);

  useEffect(() => {
    if (!socket || !roomId) return;

    socket.emit("join_room", roomId);

    socket.on("room_joined", (data: { messages: Message[]; isOfflineMode?: boolean }) => {
      setMessages(data.messages);
      if (data.isOfflineMode) {
        console.warn("Chat is running in offline mode (no persistence)");
      }
    });

    socket.on("new_message", (message: Message) => {
      setMessages((prev) => [...prev, message]);
    });

    socket.on("user_typing", (data: { username: string; isTyping: boolean }) => {
      setTypingUsers((prev) => {
        const next = new Set(prev);
        if (data.isTyping) next.add(data.username);
        else next.delete(data.username);
        return next;
      });
    });

    socket.on("error", (err: { message: string }) => {
      console.error("Socket error:", err.message);
    });

    return () => {
      socket.emit("leave_room", roomId);
      socket.off("room_joined");
      socket.off("new_message");
      socket.off("user_typing");
      socket.off("error");
    };
  }, [socket, roomId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !socket || !roomId) return;

    const encrypted = encryptMessage(input);
    socket.emit("send_message", { roomId, content: encrypted });
    setInput("");
    socket.emit("typing", { roomId, isTyping: false });
  };

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
    if (socket && roomId) {
      socket.emit("typing", { roomId, isTyping: e.target.value.length > 0 });
    }
  };

  return (
    <div className="h-screen bg-[#0a0a0c] text-[#00f2ff] flex flex-col font-mono">
      {/* Header */}
      <header className="h-16 border-b border-[#00f2ff]/20 bg-[#121214] flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center">
          <div className="relative mr-4">
            <ShieldCheck className="w-8 h-8" />
            <Circle className={`w-3 h-3 absolute -bottom-1 -right-1 fill-current ${isConnected ? "text-green-500" : "text-red-500"}`} />
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-tight uppercase">Room: {roomId}</h2>
            <p className="text-[10px] text-gray-500 uppercase">End-to-End Encrypted Tunnel</p>
          </div>
        </div>
        
        <button 
          onClick={() => navigate("/")}
          className="p-2 hover:bg-red-500/10 hover:text-red-500 rounded transition-colors"
        >
          <LogOut className="w-6 h-6" />
        </button>
      </header>

      {/* Messages Area */}
      <main className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
        <AnimatePresence initial={false}>
          {messages.map((msg) => {
            const isMe = msg.sender.username === currentUser?.username;
            return (
              <motion.div
                key={msg._id}
                initial={{ opacity: 0, x: isMe ? 20 : -20 }}
                animate={{ opacity: 1, x: 0 }}
                className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
              >
                <div className="flex items-center mb-1 space-x-2">
                  {!isMe && <span className="text-[10px] font-bold" style={{ color: msg.sender.color }}>{msg.sender.username}</span>}
                  <span className="text-[8px] text-gray-600">{new Date(msg.timestamp).toLocaleTimeString()}</span>
                  {isMe && <span className="text-[10px] font-bold" style={{ color: msg.sender.color }}>{msg.sender.username}</span>}
                </div>
                <div 
                  className={`max-w-[80%] p-3 rounded-lg text-sm border ${
                    isMe 
                    ? "bg-[#00f2ff]/5 border-[#00f2ff]/30 rounded-tr-none" 
                    : "bg-[#1a1a1d] border-white/10 rounded-tl-none"
                  }`}
                >
                  {decryptMessage(msg.content)}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </main>

      {/* Typing Indicator */}
      <div className="px-6 h-6">
        {typingUsers.size > 0 && (
          <p className="text-[10px] text-gray-500 animate-pulse italic">
            {Array.from(typingUsers).join(", ")} {typingUsers.size === 1 ? "is" : "are"} typing...
          </p>
        )}
      </div>

      {/* Input Area */}
      <footer className="p-6 bg-[#121214] border-t border-[#00f2ff]/20">
        <form onSubmit={handleSend} className="flex space-x-4">
          <input
            type="text"
            value={input}
            onChange={handleTyping}
            placeholder="Type your message..."
            className="flex-1 bg-[#1a1a1d] border border-[#00f2ff]/30 p-3 rounded focus:outline-none focus:border-[#00f2ff] transition-colors text-sm"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="bg-[#00f2ff] text-[#0a0a0c] p-3 rounded hover:bg-[#00d8e6] transition-colors disabled:opacity-50"
          >
            <Send className="w-6 h-6" />
          </button>
        </form>
      </footer>
    </div>
  );
}
