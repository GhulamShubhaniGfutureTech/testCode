"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { creator as creatorApi } from "@/lib/api";
import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { formatCents } from "@/lib/utils";
import { Users, Image, Sparkles } from "lucide-react";
import Link from "next/link";

interface Creator {
  userId: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  subscriptionPrice: number;
  postCount: number;
  subscriberCount: number;
}

export default function DiscoverPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [creators, setCreators] = useState<Creator[]>([]);
  const [loadingCreators, setLoadingCreators] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  useEffect(() => {
    loadCreators();
  }, []);

  const loadCreators = async () => {
    try {
      console.log("[Discover] Loading creators...");
      const data = await creatorApi.getAll();
      console.log("[Discover] Creators loaded:", data);
      setCreators(data || []);
    } catch (error) {
      console.error("[Discover] Failed to load creators:", error);
    } finally {
      setLoadingCreators(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }
  console.log("creators", creators);

  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-20 pb-10 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4">Discover Creators</h1>
            <p className="text-muted-foreground text-lg">
              Find and support your favorite content creators
            </p>
          </div>

          {loadingCreators ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i} className="glass border-border/50 animate-pulse">
                  <CardContent className="pt-6">
                    <div className="flex flex-col items-center text-center">
                      <div className="w-24 h-24 rounded-full bg-muted mb-4" />
                      <div className="h-6 w-32 bg-muted rounded mb-2" />
                      <div className="h-4 w-48 bg-muted rounded mb-4" />
                      <div className="h-10 w-full bg-muted rounded" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : creators.length === 0 ? (
            <Card className="glass border-border/50 text-center py-16">
              <CardContent>
                <Sparkles className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">No creators yet</h3>
                <p className="text-muted-foreground mb-4">
                  Be the first to start creating content
                </p>
                <Link href="/register?role=CREATOR">
                  <Button>Become a Creator</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-stagger">
              {creators.map((creator) => (
                <Card
                  key={creator.userId}
                  className="glass border-border/50 hover:border-primary/50 transition-colors overflow-hidden group"
                >
                  {/* Cover gradient */}
                  <div className="h-24 bg-gradient-to-br from-pink-500/20 to-purple-500/20 group-hover:from-pink-500/30 group-hover:to-purple-500/30 transition-colors" />

                  <CardContent className="-mt-12 relative">
                    <div className="flex flex-col items-center text-center">
                      <Avatar className="w-24 h-24 border-4 border-background shadow-xl">
                        {creator.avatarUrl ? (
                          <img src={creator.avatarUrl} alt={creator.displayName} className="object-cover" />
                        ) : (
                          <AvatarFallback className="bg-primary/20 text-primary text-2xl">
                            {creator.displayName?.charAt(0).toUpperCase() || "?"}
                          </AvatarFallback>
                        )}
                      </Avatar>

                      <h3 className="text-xl font-semibold mt-4 mb-1">{creator.displayName}</h3>

                      {creator.bio && (
                        <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
                          {creator.bio}
                        </p>
                      )}

                      <div className="flex items-center gap-4 mb-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Image className="w-4 h-4" />
                          {creator.postCount} posts
                        </div>
                        <div className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          {creator.subscriberCount} fans
                        </div>
                      </div>

                      <Badge variant="outline" className="mb-4">
                        {formatCents(creator.subscriptionPrice)}/month
                      </Badge>

                      <Link href={`/creator/${creator.userId}`} className="w-full">
                        <Button className="w-full glow">View Profile</Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </>
  );
}

