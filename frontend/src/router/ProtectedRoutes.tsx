// src/router/ProtectedRoutes.tsx

import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "../store/auth";

export function RequireAuth() {
    const token = useAuthStore((s) => s.token);
    console.log("RequireAuth token =", token);
  
    if (!token) {
      return <Navigate to="/login" replace />;
    }
  
    return <Outlet />;
  }
  

export function RequireAdmin() {
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  console.log("RequireAdmin token =", token, "user =", user);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== "ADMIN") {
    return <Navigate to="/app" replace />;
  }

  return <Outlet />;
}
