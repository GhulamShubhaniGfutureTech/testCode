"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { posts as postsApi, payments } from "@/lib/api";
import { subscribeToChannel } from "@/lib/ably";
import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { formatCents, formatDate } from "@/lib/utils";
import { Lock, Unlock, Image, Clock, RefreshCw } from "lucide-react";
import Link from "next/link";

interface Post {
  id: string;
  creatorId: string;
  type: "PUBLIC" | "SUBSCRIBER" | "PPV";
  text: string;
  priceCents: number | null;
  mediaUrl: string | null;
  hasAccess: boolean;
  isOwner: boolean;
  isSubscribed?: boolean;
  createdAt: string;
  creator?: {
    displayName?: string;
    user: { email: string };
  };
}

export default function FeedPage() {
  const { user, token, loading } = useAuth();
  const router = useRouter();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [unlocking, setUnlocking] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (token) {
      loadPosts();

      // Subscribe to real-time new post notifications
      const unsubscribePosts = subscribeToChannel(
        "posts",
        "new-post",
        (message) => {
          console.log("[Ably] New post notification:", message.data);
          // Show toast notification
          if (typeof window !== "undefined" && message.data?.creatorId !== user?.id) {
            showNotification("New post available! Refreshing feed...");
          }
          loadPosts();
        },
        token
      );

      // Subscribe to user-specific notifications (PPV unlocks, etc.)
      const unsubscribeUser = subscribeToChannel(
        `user:${user?.id}`,
        "ppv-unlocked",
        (message) => {
          console.log("[Ably] PPV unlocked:", message.data);
          showNotification("Content unlocked successfully! 🎉");
          loadPosts();
        },
        token
      );

      return () => {
        if (unsubscribePosts) unsubscribePosts();
        if (unsubscribeUser) unsubscribeUser();
      };
    }
  }, [token, user?.id]);

  const showNotification = (message: string) => {
    // Simple notification using a custom element
    const notification = document.createElement("div");
    notification.className = "fixed top-20 right-4 z-50 bg-primary text-primary-foreground px-4 py-3 rounded-lg shadow-lg animate-in slide-in-from-right";
    notification.textContent = message;
    document.body.appendChild(notification);
    setTimeout(() => {
      notification.classList.add("animate-out", "slide-out-to-right");
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  };

  const loadPosts = async () => {
    if (!token) return;
    setLoadingPosts(true);
    try {
      // Get personalized feed (subscribed creators + own posts)
      const data = await postsApi.getFeed(token);
      setPosts(data || []);
    } catch (error) {
      console.error("Failed to load posts:", error);
    } finally {
      setLoadingPosts(false);
    }
  };

  const handleUnlock = async (postId: string) => {
    if (!token) return;
    setUnlocking(postId);
    try {
      await payments.unlockPPV(token, postId);
      showNotification("Content unlocked! 🔓");
      await loadPosts();
    } catch (error) {
      console.error("Failed to unlock:", error);
      showNotification("Failed to unlock content");
    } finally {
      setUnlocking(null);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-20 pb-10 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold">Your Feed</h1>
              <p className="text-muted-foreground text-sm mt-1">
                Posts from creators you follow
              </p>
            </div>
            <Button variant="ghost" size="icon" onClick={loadPosts} disabled={loadingPosts}>
              <RefreshCw className={`w-4 h-4 ${loadingPosts ? 'animate-spin' : ''}`} />
            </Button>
          </div>

          {loadingPosts ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="glass border-border/50 animate-pulse">
                  <CardHeader className="flex flex-row items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-muted" />
                    <div className="space-y-2 flex-1">
                      <div className="h-4 w-32 bg-muted rounded" />
                      <div className="h-3 w-20 bg-muted rounded" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="h-48 bg-muted rounded-lg" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <Card className="glass border-border/50 text-center py-16">
              <CardContent>
                <Image className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">No posts yet</h3>
                <p className="text-muted-foreground mb-4">
                  Subscribe to creators to see their posts here
                </p>
                <Link href="/discover">
                  <Button className="glow">Discover Creators</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {posts.map((post) => (
                <Card key={post.id} className="glass border-border/50 overflow-hidden">
                  <CardHeader className="flex flex-row items-center gap-4">
                    <Link href={`/creator/${post.creatorId}`}>
                      <Avatar className="w-12 h-12 border-2 border-primary/30 hover:border-primary transition-colors">
                        <AvatarFallback className="bg-primary/20 text-primary">
                          {post.creator?.user?.email?.charAt(0).toUpperCase() || "?"}
                        </AvatarFallback>
                      </Avatar>
                    </Link>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Link href={`/creator/${post.creatorId}`} className="font-semibold hover:text-primary transition-colors">
                          {post.creator?.displayName || post.creator?.user?.email?.split("@")[0] || "Creator"}
                        </Link>
                        {post.isOwner && (
                          <Badge variant="secondary" className="text-xs">You</Badge>
                        )}
                        {post.isSubscribed && !post.isOwner && (
                          <Badge variant="outline" className="text-xs text-primary border-primary/50">Following</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        {formatDate(post.createdAt)}
                      </div>
                    </div>
                    <Badge
                      variant={
                        post.type === "PUBLIC" ? "secondary" :
                        post.type === "SUBSCRIBER" ? "default" : "warning"
                      }
                    >
                      {post.type === "PPV" ? `PPV ${formatCents(post.priceCents || 0)}` : post.type}
                    </Badge>
                  </CardHeader>

                  <CardContent>
                    {post.hasAccess ? (
                      <>
                        {post.text && <p className="mb-4">{post.text}</p>}
                        {post.mediaUrl && (
                          <div className="rounded-lg overflow-hidden bg-muted">
                            <img
                              src={`http://localhost:4000${post.mediaUrl}`}
                              alt="Post media"
                              className="w-full object-cover max-h-96"
                            />
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="relative">
                        <div className="h-64 bg-gradient-to-br from-pink-500/10 to-purple-500/10 rounded-lg flex items-center justify-center">
                          <div className="text-center">
                            <Lock className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                            <p className="text-muted-foreground mb-4">
                              {post.type === "SUBSCRIBER"
                                ? "Subscribe to unlock this content"
                                : `Unlock for ${formatCents(post.priceCents || 0)}`}
                            </p>
                            {post.type === "PPV" && (
                              <Button
                                onClick={() => handleUnlock(post.id)}
                                disabled={unlocking === post.id}
                                className="glow"
                              >
                                {unlocking === post.id ? (
                                  "Unlocking..."
                                ) : (
                                  <>
                                    <Unlock className="w-4 h-4 mr-2" />
                                    Unlock Now
                                  </>
                                )}
                              </Button>
                            )}
                            {post.type === "SUBSCRIBER" && (
                              <Link href={`/creator/${post.creatorId}`}>
                                <Button className="glow">Subscribe</Button>
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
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
