import React, { useEffect, useState } from "react";
import { useAuthStore } from "../store/auth";
import { useNavigate } from "react-router-dom";

// --- TYPES ---
interface BadMessage { id: number; bot_response: string; user_prompt: string; intent: string; created_at: string; }
interface UserData { id: number; username: string; email: string; role: string; }
interface KBItem { id: number; category: string; content: string; }
interface Stats { 
  total_users: number; 
  total_conversations: number; 
  total_messages: number; 
  bad_feedback_count: number; 
  intents: Record<string, number>; 
}

export default function AdminDashboard() {
  const { token, user } = useAuthStore();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [error, setError] = useState("");

  const [stats, setStats] = useState<Stats | null>(null);
  const [badMessages, setBadMessages] = useState<BadMessage[]>([]);
  const [users, setUsers] = useState<UserData[]>([]);
  const [kb, setKb] = useState<KBItem[]>([]);

  // --- FETCH DATA ---
  useEffect(() => {
    if (!token) { navigate("/login"); return; }
    fetchAll();
  }, [token]);

  const fetchAll = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      // CORRECTION ICI : Utilisation des backticks `
      const BASE = `http://${window.location.hostname}:8000/api/admin`;
      
      const s = await fetch(`${BASE}/stats`, { headers });
      if (!s.ok) throw new Error("Admin access denied");
      setStats(await s.json());

      setBadMessages(await (await fetch(`${BASE}/feedback/bad`, { headers })).json());
      setKb(await (await fetch(`${BASE}/knowledge`, { headers })).json());
      setUsers(await (await fetch(`${BASE}/users`, { headers })).json());
    } catch (err: any) {
      setError(err.message);
    }
  };

  // --- ACTIONS ---
  const toggleRole = async (u: UserData) => {
    const newRole = u.role === "ADMIN" ? "USER" : "ADMIN";
    if(!window.confirm(`Passer ${u.username} en ${newRole}?`)) return;
    
    // CORRECTION ICI : Utilisation des backticks `
    await fetch(`http://${window.location.hostname}:8000/api/admin/users/${u.id}/role`, {
      method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ role: newRole })
    });
    // Optimistic update
    setUsers(users.map(user => user.id === u.id ? { ...user, role: newRole } : user));
  };

  if (error) return <div className="p-10 text-center text-red-500 font-bold">{error}</div>;
  if (!stats) return <div className="p-10 text-center text-gray-500">Chargement du Dashboard...</div>;

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-800">
      {/* HEADER */}
      <header className="bg-gray-900 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold tracking-wide">TechPulse Admin</h1>
            <span className="bg-blue-600 text-xs px-2 py-1 rounded font-mono">v2.0</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
             <button onClick={() => navigate("/app")} className="text-gray-300 hover:text-white transition">← Retour au Chat</button>
             <div className="w-px h-4 bg-gray-700"></div>
             <span className="font-semibold text-blue-300">{user?.username}</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        
        {/* KPI CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card title="Utilisateurs" value={stats.total_users} icon="👥" color="blue" />
          <Card title="Conversations" value={stats.total_conversations} icon="💬" color="green" />
          <Card title="Messages IA" value={stats.total_messages} icon="🤖" color="purple" />
          <Card title="Feedback Négatif" value={stats.bad_feedback_count} icon="👎" color="red" />
        </div>

        {/* NAVIGATION TABS */}
        <div className="flex gap-8 border-b border-gray-200 mb-8">
          {["overview", "learning", "users", "kb"].map(t => (
            <button 
              key={t} 
              onClick={() => setActiveTab(t)} 
              className={`pb-3 text-sm font-bold uppercase tracking-wide transition-colors border-b-2 ${
                activeTab===t 
                ? "border-blue-600 text-blue-600" 
                : "border-transparent text-gray-400 hover:text-gray-600"
              }`}
            >
              {t === "kb" ? "Knowledge Base" : t}
            </button>
          ))}
        </div>

        {/* --- TAB CONTENT --- */}

        {/* 1. OVERVIEW TAB */}
        {activeTab === "overview" && (
           <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100">
             <h3 className="text-lg font-bold text-gray-800 mb-6">Distribution des Intentions (Ce que demandent les utilisateurs)</h3>
             <div className="space-y-6">
               {Object.entries(stats.intents).map(([intent, count]) => (
                 <div key={intent}>
                   <div className="flex justify-between text-sm mb-2">
                     <span className="font-semibold capitalize text-gray-700">{intent}</span>
                     <span className="text-gray-500">{count} messages</span>
                   </div>
                   <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                     <div 
                        className="bg-indigo-600 h-full rounded-full transition-all duration-1000 ease-out" 
                        style={{ width: `${(count / stats.total_messages) * 100}%` }}
                     ></div>
                   </div>
                 </div>
               ))}
               {Object.keys(stats.intents).length === 0 && <p className="text-gray-400 italic">Pas encore assez de données...</p>}
             </div>
           </div>
        )}

        {/* 2. LEARNING TAB (RLHF) */}
        {activeTab === "learning" && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-4 bg-red-50 border-b border-red-100 flex justify-between items-center">
               <h3 className="text-red-800 font-bold">Queue de Correction (RLHF)</h3>
               <span className="text-xs text-red-600 bg-red-100 px-2 py-1 rounded-full">{badMessages.length} items</span>
            </div>
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase font-semibold">
                <tr>
                  <th className="px-6 py-3 text-left">Utilisateur a demandé</th>
                  <th className="px-6 py-3 text-left">Bot a répondu</th>
                  <th className="px-6 py-3 text-left">Intention</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {badMessages.map((m) => (
                  <tr key={m.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4 font-medium text-gray-900">{m.user_prompt}</td>
                    <td className="px-6 py-4 text-gray-600 text-sm">{m.bot_response}</td>
                    <td className="px-6 py-4"><span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded">{m.intent}</span></td>
                  </tr>
                ))}
                {badMessages.length === 0 && (
                  <tr><td colSpan={3} className="p-8 text-center text-gray-400">Tout est calme. L'IA se porte bien ! 👍</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 3. USERS TAB */}
        {activeTab === "users" && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
             <table className="min-w-full divide-y divide-gray-100">
               <thead className="bg-gray-50 text-gray-500 text-xs uppercase font-semibold">
                 <tr>
                    <th className="px-6 py-3 text-left">Utilisateur</th>
                    <th className="px-6 py-3 text-left">Rôle Actuel</th>
                    <th className="px-6 py-3 text-left">Action</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-gray-100">
                 {users.map(u => (
                   <tr key={u.id} className="hover:bg-gray-50">
                     <td className="px-6 py-4">
                        <div className="font-bold text-gray-900">{u.username}</div>
                        <div className="text-xs text-gray-400">{u.email}</div>
                     </td>
                     <td className="px-6 py-4">
                        <span className={`px-3 py-1 text-xs font-bold rounded-full ${u.role==="ADMIN"?"bg-purple-100 text-purple-700":"bg-green-100 text-green-700"}`}>
                          {u.role}
                        </span>
                     </td>
                     <td className="px-6 py-4">
                        <button onClick={() => toggleRole(u)} className="text-blue-600 hover:text-blue-800 text-sm font-medium underline">
                          {u.role==="ADMIN"?"Rétrograder en User":"Promouvoir Admin"}
                        </button>
                     </td>
                   </tr>
                 ))}
               </tbody>
             </table>
          </div>
        )}

        {/* 4. KNOWLEDGE BASE TAB */}
        {activeTab === "kb" && (
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
             {kb.map((item) => (
               <div key={item.id} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition duration-200">
                 <div className="flex justify-between items-start mb-3">
                   <span className="bg-blue-50 text-blue-700 text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider">{item.category}</span>
                   <span className="text-gray-300 text-xs">#{item.id}</span>
                 </div>
                 <p className="text-gray-700 text-sm leading-relaxed">{item.content}</p>
               </div>
             ))}
           </div>
        )}

      </main>
    </div>
  );
}

// Helper for KPI Cards
function Card({ title, value, icon, color }: any) {
  const borderColors: any = {
    blue: "border-l-blue-500", green: "border-l-green-500", purple: "border-l-purple-500", red: "border-l-red-500"
  };
  return (
    <div className={`bg-white p-6 rounded-xl shadow-sm border-l-4 ${borderColors[color]}`}>
      <div className="flex justify-between items-start">
        <div>
           <p className="text-gray-400 text-xs font-bold uppercase tracking-wider">{title}</p>
           <h4 className="text-3xl font-extrabold text-gray-900 mt-2">{value}</h4>
        </div>
        <span className="text-3xl opacity-80">{icon}</span>
      </div>
    </div>
  );
}