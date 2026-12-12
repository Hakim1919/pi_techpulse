import React, { useState } from "react";
import { Link } from "react-router-dom";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle, loading, success

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    try {
      await fetch(`http://${window.location.hostname}:8000/api/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      // Always show success for security
      setStatus("success");
    } catch (err) {
      setStatus("success"); 
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-sm">
        <h2 className="text-xl font-bold mb-4">Mot de passe oublié ?</h2>
        {status === "success" ? (
          <div className="text-center">
            <div className="text-green-600 text-4xl mb-2">✉️</div>
            <p className="text-gray-600 mb-4">Si cet email existe, vous recevrez un lien de réinitialisation.</p>
            <p className="text-xs text-gray-400 mb-4">(Check the Backend Terminal for the Demo Link)</p>
            <Link to="/login" className="text-blue-600 hover:underline">Retour à la connexion</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-sm text-gray-600">Entrez votre email pour recevoir un lien.</p>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full px-4 py-2 border rounded" placeholder="email@example.com" />
            <button disabled={status==="loading"} type="submit" className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700">
              {status==="loading" ? "Envoi..." : "Envoyer le lien"}
            </button>
            <div className="text-center">
                <Link to="/login" className="text-sm text-gray-500 hover:underline">Annuler</Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}