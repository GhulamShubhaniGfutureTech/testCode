"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Home, Compass, Shield, LogOut, Sparkles } from "lucide-react";
import { NotificationBell } from "./notifications";

export function Navbar() {
  const { user, logout } = useAuth();

  if (!user) return null;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-border/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/feed" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold gradient-text">FanHouse</span>
          </Link>

          {/* Navigation */}
          <div className="flex items-center gap-1">
            <Link href="/feed">
              <Button variant="ghost" size="sm" className="gap-2">
                <Home className="w-4 h-4" />
                <span className="hidden sm:inline">Feed</span>
              </Button>
            </Link>

            <Link href="/discover">
              <Button variant="ghost" size="sm" className="gap-2">
                <Compass className="w-4 h-4" />
                <span className="hidden sm:inline">Discover</span>
              </Button>
            </Link>

            {user.role === "CREATOR" && (
              <Link href="/creator">
                <Button variant="ghost" size="sm" className="gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span className="hidden sm:inline">Dashboard</span>
                </Button>
              </Link>
            )}

            {user.role === "ADMIN" && (
              <Link href="/admin">
                <Button variant="ghost" size="sm" className="gap-2">
                  <Shield className="w-4 h-4" />
                  <span className="hidden sm:inline">Admin</span>
                </Button>
              </Link>
            )}
          </div>

          {/* User Section */}
          <div className="flex items-center gap-2">
            {/* Notification Bell with Real-time Updates */}
            <NotificationBell />
            
            <Badge variant={user.role === "ADMIN" ? "destructive" : user.role === "CREATOR" ? "default" : "secondary"}>
              {user.role}
            </Badge>
            <Avatar className="w-8 h-8 border-2 border-primary/50">
              <AvatarFallback className="bg-primary/20 text-primary text-sm">
                {user.email.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <Button variant="ghost" size="icon" onClick={logout}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}

