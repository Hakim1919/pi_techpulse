import React, { useState } from "react";
import { useAuthStore } from "../store/auth";
import { useNavigate } from "react-router-dom";

export default function Profile() {
  const { user, token, setAuth } = useAuthStore();
  const navigate = useNavigate();
  
  const [username, setUsername] = useState(user?.username || "");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState({ type: "", text: "" });

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`http://${window.location.hostname}:8000/api/auth/me`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ username, password: password || undefined }),
      });

      if (res.ok) {
        const updatedUser = await res.json();
        // Update store but keep token
        setAuth(token!, updatedUser);
        setMsg({ type: "success", text: "Profil mis à jour avec succès !" });
        setPassword(""); // Clear password field
      } else {
        setMsg({ type: "error", text: "Erreur lors de la mise à jour." });
      }
    } catch (err) {
      setMsg({ type: "error", text: "Erreur réseau." });
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        <h2 className="text-2xl font-bold mb-6 text-gray-800">Mon Profil</h2>
        
        {msg.text && (
          <div className={`p-3 rounded mb-4 text-sm ${msg.type === "success" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
            {msg.text}
          </div>
        )}

        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Email (Non modifiable)</label>
            <input disabled value={user?.email} className="w-full px-4 py-2 border bg-gray-100 rounded text-gray-500" />
          </div>
          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Nom d'utilisateur</label>
            <input value={username} onChange={e => setUsername(e.target.value)} className="w-full px-4 py-2 border rounded focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Nouveau mot de passe (Laisser vide pour garder l'actuel)</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="********" className="w-full px-4 py-2 border rounded focus:ring-2 focus:ring-blue-500" />
          </div>
          <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 font-bold">Sauvegarder</button>
        </form>
        <button onClick={() => navigate("/app")} className="w-full mt-4 text-gray-500 text-sm hover:underline">Retour au Chat</button>
      </div>
    </div>
  );
}