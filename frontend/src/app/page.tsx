"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sparkles, Users, Lock, Zap } from "lucide-react";

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      if (user.role === "ADMIN") {
        router.push("/admin");
      } else if (user.role === "CREATOR") {
        router.push("/creator");
      } else {
        router.push("/feed");
      }
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (user) {
    return null;
  }

  return (
    <main className="min-h-screen relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-pink-900/20 via-background to-purple-900/20" />
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
      </div>

      {/* Content */}
      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Header */}
        <header className="flex items-center justify-between p-6">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold gradient-text">FanHouse</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href="/register">
              <Button className="glow">Get Started</Button>
            </Link>
          </div>
        </header>

        {/* Hero */}
        <div className="flex-1 flex items-center justify-center px-6">
          <div className="max-w-4xl text-center animate-stagger">
            <h1 className="text-5xl md:text-7xl font-bold mb-6 tracking-tight">
              Connect with{" "}
              <span className="gradient-text">creators</span>
              <br />
              you love
            </h1>
            <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
              Exclusive content, direct access, and authentic connections.
              Support your favorite creators and unlock premium experiences.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/register">
                <Button size="lg" className="glow text-lg px-8">
                  Start Creating
                </Button>
              </Link>
              <Link href="/register?role=FAN">
                <Button size="lg" variant="outline" className="text-lg px-8">
                  Explore Creators
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Features */}
        <div className="py-20 px-6">
          <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-8">
            <div className="glass rounded-2xl p-8 text-center">
              <div className="w-14 h-14 rounded-xl bg-pink-500/20 flex items-center justify-center mx-auto mb-4">
                <Users className="w-7 h-7 text-pink-500" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Build Community</h3>
              <p className="text-muted-foreground">
                Connect directly with fans through exclusive content and real-time interactions
              </p>
            </div>
            <div className="glass rounded-2xl p-8 text-center">
              <div className="w-14 h-14 rounded-xl bg-purple-500/20 flex items-center justify-center mx-auto mb-4">
                <Lock className="w-7 h-7 text-purple-500" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Gated Content</h3>
              <p className="text-muted-foreground">
                Offer subscription-only posts and pay-per-view exclusive content
              </p>
            </div>
            <div className="glass rounded-2xl p-8 text-center">
              <div className="w-14 h-14 rounded-xl bg-blue-500/20 flex items-center justify-center mx-auto mb-4">
                <Zap className="w-7 h-7 text-blue-500" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Real-time</h3>
              <p className="text-muted-foreground">
                Instant notifications, presence indicators, and live updates
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

