import React, { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token");
  
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      const res = await fetch(`http://${window.location.hostname}:8000/api/auth/reset-password-confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, new_password: password }),
      });
      
      const data = await res.json();
      if (res.ok) {
        alert("Mot de passe modifié ! Connectez-vous.");
        navigate("/login");
      } else {
        setMsg(data.detail || "Erreur");
      }
    } catch (err) { setMsg("Erreur réseau"); }
  };

  if (!token) return <div className="p-10 text-center">Lien invalide.</div>;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded shadow-md w-full max-w-sm">
        <h2 className="text-xl font-bold mb-4">Nouveau mot de passe</h2>
        {msg && <div className="text-red-500 mb-4">{msg}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input 
            type="password" 
            required 
            placeholder="Nouveau mot de passe"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="w-full px-4 py-2 border rounded"
          />
          <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded">
            Confirmer
          </button>
        </form>
      </div>
    </div>
  );
}