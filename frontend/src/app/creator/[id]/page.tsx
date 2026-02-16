"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { creator as creatorApi, posts as postsApi, payments } from "@/lib/api";
import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { formatCents, formatDate } from "@/lib/utils";
import { Users, Image, Lock, Unlock, Check, Clock } from "lucide-react";

interface CreatorProfile {
  userId: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  subscriptionPrice: number;
  postCount: number;
  subscriberCount: number;
}

interface Post {
  id: string;
  type: "PUBLIC" | "SUBSCRIBER" | "PPV";
  text: string;
  priceCents: number | null;
  mediaUrl: string | null;
  hasAccess: boolean;
  createdAt: string;
}

export default function CreatorProfilePage() {
  const params = useParams();
  const creatorId = params.id as string;
  const { user, token, loading } = useAuth();
  const router = useRouter();

  const [profile, setProfile] = useState<CreatorProfile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [subscribing, setSubscribing] = useState(false);
  const [unlocking, setUnlocking] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (creatorId && token) {
      loadData();
    }
  }, [creatorId, token]);

  const loadData = async () => {
    if (!token) return;
    try {
      const [profileData, postsData, subStatus] = await Promise.all([
        creatorApi.getById(creatorId),
        postsApi.getByCreator(creatorId, token),
        payments.getSubscriptionStatus(token, creatorId),
      ]);
      setProfile(profileData);
      setPosts(postsData);
      setIsSubscribed(subStatus.subscribed);
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleSubscribe = async () => {
    if (!token) return;
    setSubscribing(true);
    try {
      await payments.subscribe(token, creatorId);
      await loadData();
    } catch (error) {
      console.error("Failed to subscribe:", error);
    } finally {
      setSubscribing(false);
    }
  };

  const handleUnlock = async (postId: string) => {
    if (!token) return;
    setUnlocking(postId);
    try {
      await payments.unlockPPV(token, postId);
      await loadData();
    } catch (error) {
      console.error("Failed to unlock:", error);
    } finally {
      setUnlocking(null);
    }
  };

  if (loading || !user || loadingProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!profile) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen pt-20 pb-10 px-4 flex items-center justify-center">
          <p className="text-muted-foreground">Creator not found</p>
        </main>
      </>
    );
  }

  const isOwner = user.id === creatorId;

  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-20 pb-10 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Profile Header */}
          <Card className="glass border-border/50 overflow-hidden mb-8">
            <div className="h-32 bg-gradient-to-br from-pink-500/30 to-purple-500/30" />
            <CardContent className="-mt-16 relative">
              <div className="flex flex-col md:flex-row items-center md:items-end gap-6">
                <Avatar className="w-32 h-32 border-4 border-background shadow-xl">
                  {profile.avatarUrl ? (
                    <img src={profile.avatarUrl} alt={profile.displayName} className="object-cover" />
                  ) : (
                    <AvatarFallback className="bg-primary/20 text-primary text-4xl">
                      {profile.displayName?.charAt(0).toUpperCase() || "?"}
                    </AvatarFallback>
                  )}
                </Avatar>

                <div className="flex-1 text-center md:text-left">
                  <h1 className="text-3xl font-bold mb-2">{profile.displayName}</h1>
                  {profile.bio && (
                    <p className="text-muted-foreground mb-4">{profile.bio}</p>
                  )}
                  <div className="flex items-center justify-center md:justify-start gap-6 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Image className="w-4 h-4" />
                      {profile.postCount} posts
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      {profile.subscriberCount} subscribers
                    </div>
                  </div>
                </div>

                {!isOwner && (
                  <div className="flex flex-col items-center gap-2">
                    <Badge variant="outline" className="text-lg px-4 py-1">
                      {formatCents(profile.subscriptionPrice)}/month
                    </Badge>
                    {isSubscribed ? (
                      <Button disabled className="w-full">
                        <Check className="w-4 h-4 mr-2" />
                        Subscribed
                      </Button>
                    ) : (
                      <Button
                        onClick={handleSubscribe}
                        disabled={subscribing}
                        className="w-full glow"
                      >
                        {subscribing ? "Subscribing..." : "Subscribe"}
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Posts */}
          <h2 className="text-2xl font-bold mb-6">Posts</h2>

          {posts.length === 0 ? (
            <Card className="glass border-border/50 text-center py-12">
              <CardContent>
                <Image className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No posts yet</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {posts.map((post) => (
                <Card key={post.id} className="glass border-border/50 overflow-hidden">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="w-4 h-4" />
                      {formatDate(post.createdAt)}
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
                        <p className="mb-4">{post.text}</p>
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
                      <div className="h-48 bg-gradient-to-br from-pink-500/10 to-purple-500/10 rounded-lg flex items-center justify-center">
                        <div className="text-center">
                          <Lock className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
                          <p className="text-muted-foreground mb-3">
                            {post.type === "SUBSCRIBER"
                              ? "Subscribe to unlock"
                              : `Unlock for ${formatCents(post.priceCents || 0)}`}
                          </p>
                          {post.type === "PPV" && (
                            <Button
                              size="sm"
                              onClick={() => handleUnlock(post.id)}
                              disabled={unlocking === post.id}
                              className="glow"
                            >
                              {unlocking === post.id ? (
                                "Unlocking..."
                              ) : (
                                <>
                                  <Unlock className="w-4 h-4 mr-1" />
                                  Unlock
                                </>
                              )}
                            </Button>
                          )}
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

