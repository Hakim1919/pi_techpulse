import React, { useState } from "react";
import { useAuthStore } from "../store/auth";
import { useNavigate, Link } from "react-router-dom";

const API_URL = `http://${window.location.hostname}:8000`;

export default function Login() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = new URLSearchParams();
    body.append("username", email);
    body.append("password", password);

    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body,
      });
      if (!res.ok) throw new Error("Email ou mot de passe incorrect");
      
      const data = await res.json();
      const meRes = await fetch(`${API_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${data.access_token}` },
      });
      const userData = await meRes.json();
      setAuth(data.access_token, userData);
      navigate(userData.role === "ADMIN" ? "/admin" : "/app");
    } catch (err: any) {
      setError(err.message || "Erreur réseau");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-900 to-purple-900">
      <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md bg-opacity-95">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">TechPulse AI</h1>
          <p className="text-gray-500 mt-2">Support Client Intelligent</p>
        </div>
        
        {error && <div className="bg-red-100 text-red-600 p-3 rounded mb-4 text-sm font-medium">{error}</div>}
        
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Email</label>
            <input 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition" 
              placeholder="admin@example.com" 
            />
          </div>
          
          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Mot de passe</label>
            <input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition" 
              placeholder="••••••••" 
            />
            {/* --- NEW LINK HERE --- */}
            <div className="text-right mt-2">
              <Link to="/forgot-password" className="text-sm text-purple-600 hover:text-purple-800 font-semibold hover:underline">
                Mot de passe oublié ?
              </Link>
            </div>
          </div>
          
          <button type="submit" className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-lg font-bold shadow-lg hover:shadow-xl transition transform hover:-translate-y-0.5">
            Se connecter
          </button>
        </form>
        
        <p className="mt-6 text-center text-gray-600 text-sm">
          Pas encore de compte ? <Link to="/register" className="text-purple-600 font-bold hover:underline">S'inscrire</Link>
        </p>
      </div>
    </div>
  );
}