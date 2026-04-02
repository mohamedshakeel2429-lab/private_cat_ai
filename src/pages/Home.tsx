import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { generateAnonymousUser } from "../lib/utils.ts";
import { Terminal, Shield, Zap } from "lucide-react";

export default function Home() {
  const [username, setUsername] = useState("");
  const [roomName, setRoomName] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const user = generateAnonymousUser();
    setUsername(user.username);
    localStorage.setItem("cyber_user", JSON.stringify(user));
  }, []);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomName.trim()) return;

    setLoading(true);
    try {
      const user = JSON.parse(localStorage.getItem("cyber_user") || "{}");
      
      // In this environment, we'll use a simple token generation for the demo
      // The server expects a JWT, but for anonymous access we can simplify or add a route
      // Let's add a simple fetch to a mock endpoint we'll create in the server
      const res = await fetch("/api/auth/anonymous", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(user),
      });
      
      const data = await res.json();
      if (data.token) {
        localStorage.setItem("cyber_token", data.token);
        navigate(`/chat/${roomName}`);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-[#00f2ff] flex flex-col items-center justify-center p-4 font-mono">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-[#121214] border border-[#00f2ff]/20 p-8 rounded-lg shadow-[0_0_20px_rgba(0,242,255,0.1)]"
      >
        <div className="flex items-center justify-center mb-8">
          <Terminal className="w-12 h-12 mr-4" />
          <h1 className="text-3xl font-bold tracking-tighter uppercase">CyberChat</h1>
        </div>

        <div className="space-y-6">
          <div className="p-4 bg-[#1a1a1d] border-l-4 border-[#00f2ff] rounded">
            <p className="text-xs text-gray-400 uppercase mb-1">Assigned Identity</p>
            <p className="text-lg font-bold">{username || "Generating..."}</p>
          </div>

          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label className="block text-xs uppercase text-gray-400 mb-2">Target Room</label>
              <input
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Enter room name..."
                className="w-full bg-[#1a1a1d] border border-[#00f2ff]/30 p-3 rounded focus:outline-none focus:border-[#00f2ff] transition-colors"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#00f2ff] text-[#0a0a0c] font-bold py-3 rounded uppercase tracking-widest hover:bg-[#00d8e6] transition-colors disabled:opacity-50 flex items-center justify-center"
            >
              {loading ? "Establishing Link..." : "Initialize Connection"}
            </button>
          </form>
        </div>

        <div className="mt-8 grid grid-cols-3 gap-4 text-[10px] text-gray-500 uppercase text-center">
          <div className="flex flex-col items-center">
            <Shield className="w-4 h-4 mb-1" />
            <span>Anonymous</span>
          </div>
          <div className="flex flex-col items-center">
            <Zap className="w-4 h-4 mb-1" />
            <span>Real-time</span>
          </div>
          <div className="flex flex-col items-center">
            <Shield className="w-4 h-4 mb-1" />
            <span>Encrypted</span>
          </div>
        </div>
      </motion.div>
      
      <div className="mt-8 text-[10px] text-gray-600 tracking-[0.2em] uppercase">
        System Status: Operational // Secure Node Active
      </div>
    </div>
  );
}
