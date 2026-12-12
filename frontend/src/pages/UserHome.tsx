// src/pages/UserHome.tsx
import React, { useEffect, useState, useRef } from "react";
import { useAuthStore } from "../store/auth";
import { useNavigate } from "react-router-dom";

// Types
interface Conversation {
  id: number;
  title: string;
  created_at: string;
}

interface Message {
  id: number;
  content: string;
  sender_type: "user" | "bot";
  created_at: string;
  is_helpful?: boolean;
}

const API_URL = `http://${window.location.hostname}:8000`;

export default function UserHome() {
  const { user, token, logout } = useAuthStore();
  const navigate = useNavigate();
  
  // Data State
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  
  // UI State
  const [inputValue, setInputValue] = useState("");
  const [isSending, setIsSending] = useState(false);
  
  // Renaming State
  const [editingConvId, setEditingConvId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // --- EFFECTS ---
  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchConversations();
  }, [token, navigate]);

  useEffect(() => {
    if (activeConvId) {
      fetchMessages(activeConvId);
    } else {
      setMessages([]);
    }
  }, [activeConvId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // --- API ACTIONS ---
  const fetchConversations = async () => {
    try {
      const res = await fetch(`${API_URL}/api/chat/conversations`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setConversations(await res.json());
    } catch (err) { console.error(err); }
  };

  const fetchMessages = async (convId: number) => {
    try {
      const res = await fetch(`${API_URL}/api/chat/conversations/${convId}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setMessages(await res.json());
    } catch (err) { console.error(err); }
  };

  const createNewChat = async () => {
    try {
      const res = await fetch(`${API_URL}/api/chat/conversations`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title: "Nouvelle Conversation" }),
      });
      if (res.ok) {
        const newConv = await res.json();
        setConversations([newConv, ...conversations]);
        setActiveConvId(newConv.id);
        startEditing(newConv);
      }
    } catch (err) { console.error(err); }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputValue.trim() || !activeConvId || isSending) return;

    const tempContent = inputValue;
    setInputValue("");
    setIsSending(true);

    try {
      const res = await fetch(`${API_URL}/api/chat/conversations/${activeConvId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content: tempContent }),
      });

      if (res.ok) {
        const newMessages = await res.json();
        setMessages((prev) => [...prev, ...newMessages]);
      }
    } catch (err) {
      console.error("Failed to send", err);
      setInputValue(tempContent);
    } finally {
      setIsSending(false);
    }
  };

  // --- FEATURES ---
  const startEditing = (conv: Conversation) => {
    setEditingConvId(conv.id);
    setEditTitle(conv.title);
  };

  const saveTitle = async () => {
    if (!editingConvId || !editTitle.trim()) return cancelEditing();
    try {
      const res = await fetch(`${API_URL}/api/chat/conversations/${editingConvId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title: editTitle }),
      });
      if (res.ok) {
        setConversations(conversations.map(c => c.id === editingConvId ? { ...c, title: editTitle } : c));
      }
    } catch (err) { console.error(err); }
    setEditingConvId(null);
  };

  const cancelEditing = () => {
    setEditingConvId(null);
    setEditTitle("");
  };

  const deleteConversation = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (!window.confirm("Supprimer cette conversation ?")) return;
    try {
      const res = await fetch(`${API_URL}/api/chat/conversations/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setConversations(conversations.filter(c => c.id !== id));
        if (activeConvId === id) setActiveConvId(null);
      }
    } catch (err) { console.error(err); }
  };

  const handleRateMessage = async (msgId: number, isHelpful: boolean) => {
    try {
      const res = await fetch(`${API_URL}/api/chat/messages/${msgId}/feedback?helpful=${isHelpful}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) alert(isHelpful ? "Merci ! 👍" : "Noté ! 👎");
    } catch (err) { console.error(err); }
  };

  const handleLogout = () => { logout(); navigate("/login"); };

  return (
    <div className="flex h-screen bg-gray-100 font-sans">
      {/* SIDEBAR */}
      <div className="w-72 bg-gray-900 text-white flex flex-col shadow-lg">
        <div className="p-4 border-b border-gray-700">
          <h2 className="font-bold text-lg tracking-wide">AI Support</h2>
          <p className="text-xs text-gray-400 mt-1">{user?.username}</p>
        </div>
        <div className="p-4">
          <button onClick={createNewChat} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 font-medium text-sm">
            + Nouvelle conversation
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto px-2 space-y-1">
          {conversations.map((conv) => (
            <div key={conv.id} className="relative group">
              {editingConvId === conv.id ? (
                <div className="p-2 bg-gray-800 rounded-lg flex items-center gap-2">
                  <input autoFocus value={editTitle} onChange={(e) => setEditTitle(e.target.value)} onBlur={saveTitle} onKeyDown={(e) => e.key === 'Enter' && saveTitle()} className="w-full bg-gray-700 text-white text-sm px-2 py-1 rounded outline-none"/>
                </div>
              ) : (
                <button onClick={() => setActiveConvId(conv.id)} className={`w-full text-left p-3 rounded-lg transition-colors flex justify-between items-center group ${activeConvId === conv.id ? "bg-gray-800 border-l-4 border-blue-500" : "hover:bg-gray-800"}`}>
                  <div className="truncate w-40">
                    <p className="truncate text-sm font-medium">{conv.title}</p>
                    <p className="text-xs text-gray-500 mt-1">{new Date(conv.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className={`flex gap-2 ${activeConvId === conv.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                    <span onClick={(e) => { e.stopPropagation(); startEditing(conv); }} className="text-gray-400 hover:text-white cursor-pointer p-1">✏️</span>
                    <span onClick={(e) => deleteConversation(e, conv.id)} className="text-gray-400 hover:text-red-400 cursor-pointer p-1">🗑️</span>
                  </div>
                </button>
              )}
            </div>
          ))}
        </div>
        <div className="p-4 border-t border-gray-700">
           <button onClick={() => navigate("/profile")} className="w-full text-gray-300 hover:text-white text-sm flex items-center gap-2 font-medium mb-3">
    👤 Mon Profil
  </button>
          {/* ADMIN BUTTON */}
          {user?.role === "ADMIN" && (
            <button onClick={() => navigate("/admin")} className="w-full text-yellow-400 hover:text-yellow-300 text-sm flex items-center gap-2 font-medium mb-3 bg-gray-800 p-2 rounded">
              📊 Dashboard Admin
            </button>
          )}
          <button onClick={handleLogout} className="w-full text-red-400 hover:text-red-300 text-sm flex items-center gap-2 font-medium">
            Se déconnecter
          </button>
        </div>
      </div>

      {/* CHAT AREA */}
      <div className="flex-1 flex flex-col bg-white">
        {activeConvId ? (
          <>
            <div className="h-16 border-b flex items-center px-6 bg-white shadow-sm z-10">
              <h3 className="font-semibold text-gray-700 text-lg">{conversations.find(c => c.id === activeConvId)?.title}</h3>
            </div>
            <div className="flex-1 overflow-y-auto p-6 bg-gray-50 space-y-4">
              {messages.length === 0 && <div className="flex justify-center items-center h-full text-gray-400"><p>Dites "Bonjour" pour commencer...</p></div>}
              {messages.map((msg) => (
                <div key={msg.id} className={`flex flex-col ${msg.sender_type === "user" ? "items-end" : "items-start"}`}>
                  <div className={`max-w-[70%] p-3 rounded-2xl shadow-sm text-sm ${msg.sender_type === "user" ? "bg-blue-600 text-white rounded-br-none" : "bg-white border border-gray-200 text-gray-800 rounded-bl-none"}`}>
                    {msg.content}
                  </div>
                  {msg.sender_type === "bot" && (
                    <div className="flex gap-3 mt-1 ml-1 text-gray-400 text-xs">
                      <button onClick={() => handleRateMessage(msg.id, true)} className="hover:text-green-600">👍 Helpful</button>
                      <button onClick={() => handleRateMessage(msg.id, false)} className="hover:text-red-600">👎 Bad</button>
                    </div>
                  )}
                </div>
              ))}
              <div ref={messagesEndRef} />
              {isSending && <div className="flex justify-start"><div className="bg-gray-200 text-gray-500 text-xs px-3 py-2 rounded-full animate-pulse">L'IA écrit...</div></div>}
            </div>
            <div className="p-4 bg-white border-t">
              <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto flex gap-4">
                <input type="text" value={inputValue} onChange={(e) => setInputValue(e.target.value)} placeholder="Tapez votre message..." className="flex-1 p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" disabled={isSending}/>
                <button type="submit" disabled={isSending || !inputValue.trim()} className="bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 font-medium disabled:opacity-50">Envoyer</button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center bg-gray-50">
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Bienvenue, {user?.username}</h1>
            <button onClick={createNewChat} className="bg-blue-600 text-white px-8 py-3 rounded-full hover:bg-blue-700 shadow-lg mt-4">Commencer</button>
          </div>
        )}
      </div>
    </div>
  );
}