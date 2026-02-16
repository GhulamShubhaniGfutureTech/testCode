"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { admin as adminApi } from "@/lib/api";
import { subscribeToChannel } from "@/lib/ably";
import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCents, formatDate } from "@/lib/utils";
import {
  Users,
  Sparkles,
  FileText,
  DollarSign,
  Clock,
  CheckCircle,
  XCircle,
  Ban,
  Play,
  AlertCircle,
  TrendingUp,
} from "lucide-react";

export default function AdminPage() {
  const { user, token, loading } = useAuth();
  const router = useRouter();

  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [creators, setCreators] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
      return;
    }
    if (!loading && user && user.role !== "ADMIN") {
      router.push("/feed");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (token && user?.role === "ADMIN") {
      loadData();

      // Subscribe to real-time admin events
      const unsubscribe = subscribeToChannel(
        "admin",
        "*",
        () => loadData(),
        token
      );

      return () => {
        if (unsubscribe) unsubscribe();
      };
    }
  }, [token, user]);

  const loadData = async () => {
    if (!token) return;
    try {
      const [statsData, usersData, creatorsData, postsData, transactionsData] =
        await Promise.all([
          adminApi.getStats(token),
          adminApi.getUsers(token),
          adminApi.getCreators(token),
          adminApi.getPosts(token),
          adminApi.getTransactions(token),
        ]);
      setStats(statsData);
      setUsers(usersData);
      setCreators(creatorsData);
      setPosts(postsData);
      setTransactions(transactionsData);
    } catch (error) {
      console.error("Failed to load admin data:", error);
    } finally {
      setLoadingData(false);
    }
  };

  const handleApproveCreator = async (userId: string) => {
    if (!token) return;
    await adminApi.approveCreator(token, userId);
    await loadData();
  };

  const handleRejectCreator = async (userId: string) => {
    if (!token) return;
    await adminApi.rejectCreator(token, userId);
    await loadData();
  };

  const handleDisableCreator = async (userId: string) => {
    if (!token) return;
    await adminApi.disableCreator(token, userId);
    await loadData();
  };

  const handleEnableCreator = async (userId: string) => {
    if (!token) return;
    await adminApi.enableCreator(token, userId);
    await loadData();
  };

  const handleDisablePost = async (postId: string) => {
    if (!token) return;
    await adminApi.disablePost(token, postId);
    await loadData();
  };

  const handleEnablePost = async (postId: string) => {
    if (!token) return;
    await adminApi.enablePost(token, postId);
    await loadData();
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (user.role !== "ADMIN") {
    return null;
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-20 pb-10 px-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold mb-8">Admin Panel</h1>

          {/* Stats Cards */}
          {loadingData ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i} className="glass border-border/50 animate-pulse">
                  <CardContent className="py-6">
                    <div className="h-8 bg-muted rounded mb-2" />
                    <div className="h-4 bg-muted rounded w-1/2" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : stats && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
              <Card className="glass border-border/50">
                <CardContent className="py-6 text-center">
                  <Users className="w-6 h-6 mx-auto text-blue-500 mb-2" />
                  <div className="text-2xl font-bold">{stats.totalUsers}</div>
                  <div className="text-xs text-muted-foreground">Users</div>
                </CardContent>
              </Card>
              <Card className="glass border-border/50">
                <CardContent className="py-6 text-center">
                  <Sparkles className="w-6 h-6 mx-auto text-pink-500 mb-2" />
                  <div className="text-2xl font-bold">{stats.totalCreators}</div>
                  <div className="text-xs text-muted-foreground">Creators</div>
                </CardContent>
              </Card>
              <Card className="glass border-border/50">
                <CardContent className="py-6 text-center">
                  <Clock className="w-6 h-6 mx-auto text-amber-500 mb-2" />
                  <div className="text-2xl font-bold">{stats.pendingCreators}</div>
                  <div className="text-xs text-muted-foreground">Pending</div>
                </CardContent>
              </Card>
              <Card className="glass border-border/50">
                <CardContent className="py-6 text-center">
                  <FileText className="w-6 h-6 mx-auto text-purple-500 mb-2" />
                  <div className="text-2xl font-bold">{stats.totalPosts}</div>
                  <div className="text-xs text-muted-foreground">Posts</div>
                </CardContent>
              </Card>
              <Card className="glass border-border/50">
                <CardContent className="py-6 text-center">
                  <TrendingUp className="w-6 h-6 mx-auto text-emerald-500 mb-2" />
                  <div className="text-2xl font-bold">{stats.totalTransactions}</div>
                  <div className="text-xs text-muted-foreground">Transactions</div>
                </CardContent>
              </Card>
              <Card className="glass border-border/50">
                <CardContent className="py-6 text-center">
                  <DollarSign className="w-6 h-6 mx-auto text-green-500 mb-2" />
                  <div className="text-2xl font-bold">{formatCents(stats.totalRevenueCents)}</div>
                  <div className="text-xs text-muted-foreground">Revenue</div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Tabs */}
          <Tabs defaultValue="creators" className="space-y-6">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="creators">Creators</TabsTrigger>
              <TabsTrigger value="users">Users</TabsTrigger>
              <TabsTrigger value="posts">Posts</TabsTrigger>
              <TabsTrigger value="transactions">Ledger</TabsTrigger>
            </TabsList>

            {/* Creators Tab */}
            <TabsContent value="creators">
              <Card className="glass border-border/50">
                <CardHeader>
                  <CardTitle>Creator Management</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {creators.length === 0 ? (
                      <p className="text-muted-foreground text-center py-8">No creators yet</p>
                    ) : (
                      creators.map((creator) => (
                        <div
                          key={creator.userId}
                          className="flex items-center justify-between p-4 rounded-lg bg-muted/30"
                        >
                          <div>
                            <div className="font-medium">{creator.user.email}</div>
                            <div className="text-sm text-muted-foreground">
                              Joined {formatDate(creator.user.createdAt)}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge
                              variant={
                                creator.verificationStatus === "APPROVED" ? "success" :
                                creator.verificationStatus === "PENDING" ? "warning" : "destructive"
                              }
                            >
                              {creator.verificationStatus}
                            </Badge>
                            {creator.disabled && (
                              <Badge variant="destructive">DISABLED</Badge>
                            )}
                            <div className="flex gap-1">
                              {creator.verificationStatus === "PENDING" && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleApproveCreator(creator.userId)}
                                    className="text-emerald-500"
                                  >
                                    <CheckCircle className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleRejectCreator(creator.userId)}
                                    className="text-destructive"
                                  >
                                    <XCircle className="w-4 h-4" />
                                  </Button>
                                </>
                              )}
                              {creator.disabled ? (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleEnableCreator(creator.userId)}
                                  className="text-emerald-500"
                                >
                                  <Play className="w-4 h-4" />
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleDisableCreator(creator.userId)}
                                  className="text-destructive"
                                >
                                  <Ban className="w-4 h-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Users Tab */}
            <TabsContent value="users">
              <Card className="glass border-border/50">
                <CardHeader>
                  <CardTitle>All Users</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {users.map((u) => (
                      <div
                        key={u.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-muted/30"
                      >
                        <div>
                          <div className="font-medium">{u.email}</div>
                          <div className="text-sm text-muted-foreground">
                            {formatDate(u.createdAt)}
                          </div>
                        </div>
                        <Badge variant={
                          u.role === "ADMIN" ? "destructive" :
                          u.role === "CREATOR" ? "default" : "secondary"
                        }>
                          {u.role}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Posts Tab */}
            <TabsContent value="posts">
              <Card className="glass border-border/50">
                <CardHeader>
                  <CardTitle>All Posts</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {posts.length === 0 ? (
                      <p className="text-muted-foreground text-center py-8">No posts yet</p>
                    ) : (
                      posts.map((post) => (
                        <div
                          key={post.id}
                          className="flex items-center justify-between p-4 rounded-lg bg-muted/30"
                        >
                          <div className="flex-1">
                            <div className="font-medium line-clamp-1">
                              {post.text || "(No text)"}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              By {post.creator?.user?.email} • {formatDate(post.createdAt)}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={
                              post.type === "PUBLIC" ? "secondary" :
                              post.type === "SUBSCRIBER" ? "default" : "warning"
                            }>
                              {post.type}
                            </Badge>
                            {post.disabled && (
                              <Badge variant="destructive">DISABLED</Badge>
                            )}
                            {post.disabled ? (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleEnablePost(post.id)}
                                className="text-emerald-500"
                              >
                                <Play className="w-4 h-4" />
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDisablePost(post.id)}
                                className="text-destructive"
                              >
                                <Ban className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Transactions Tab */}
            <TabsContent value="transactions">
              <Card className="glass border-border/50">
                <CardHeader>
                  <CardTitle>Transaction Ledger</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-sm text-muted-foreground mb-4">
                    <AlertCircle className="inline w-4 h-4 mr-1" />
                    Append-only ledger - transactions cannot be modified
                  </div>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {transactions.length === 0 ? (
                      <p className="text-muted-foreground text-center py-8">No transactions yet</p>
                    ) : (
                      transactions.map((tx) => (
                        <div
                          key={tx.id}
                          className="flex items-center justify-between p-3 rounded-lg bg-muted/30 font-mono text-sm"
                        >
                          <div className="flex items-center gap-3">
                            <Badge variant={tx.amountCents > 0 ? "success" : "secondary"}>
                              {tx.type}
                            </Badge>
                            <span className="text-muted-foreground">
                              {tx.user?.email || tx.userId.slice(0, 8)}
                            </span>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className={tx.amountCents > 0 ? "text-emerald-500" : "text-muted-foreground"}>
                              {tx.amountCents > 0 ? "+" : ""}{formatCents(tx.amountCents)}
                            </span>
                            <span className="text-muted-foreground text-xs">
                              {formatDate(tx.createdAt)}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </>
  );
}

