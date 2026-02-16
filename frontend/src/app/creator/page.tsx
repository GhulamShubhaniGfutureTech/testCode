"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { creator as creatorApi, posts as postsApi } from "@/lib/api";
import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertCircle,
  CheckCircle,
  Clock,
  Upload,
  Image,
  DollarSign,
  Users,
  FileText,
  Sparkles,
} from "lucide-react";

export default function CreatorDashboard() {
  const { user, token, loading, refreshUser } = useAuth();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [creatorStatus, setCreatorStatus] = useState<any>(null);
  const [creatorProfile, setCreatorProfile] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loadingStatus, setLoadingStatus] = useState(true);

  // New post form
  const [postText, setPostText] = useState("");
  const [postType, setPostType] = useState<string>("PUBLIC");
  const [postPrice, setPostPrice] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
      return;
    }
    if (!loading && user && user.role !== "CREATOR") {
      router.push("/feed");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (token && user?.role === "CREATOR") {
      loadData();
    }
  }, [token, user]);

  const loadData = async () => {
    if (!token) return;
    try {
      const [status, profile, userPosts] = await Promise.all([
        creatorApi.getStatus(token),
        creatorApi.getProfile(token).catch(() => null),
        postsApi.getMyPosts(token).catch(() => []),
      ]);
      setCreatorStatus(status);
      setCreatorProfile(profile);
      setPosts(userPosts);
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoadingStatus(false);
    }
  };

  const handleSimulateVerification = async (approved: boolean) => {
    if (!token) return;
    try {
      await creatorApi.simulateVerification(token, approved);
      await refreshUser();
      await loadData();
    } catch (error) {
      console.error("Failed to simulate verification:", error);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    setCreating(true);
    try {
      const formData = new FormData();
      formData.append("text", postText);
      formData.append("type", postType);
      if (postType === "PPV" && postPrice) {
        formData.append("priceCents", String(parseInt(postPrice) * 100));
      }
      if (selectedFile) {
        formData.append("media", selectedFile);
      }

      await postsApi.create(token, formData);
      setPostText("");
      setPostType("PUBLIC");
      setPostPrice("");
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      await loadData();
    } catch (error) {
      console.error("Failed to create post:", error);
    } finally {
      setCreating(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const isPending = creatorStatus?.verificationStatus === "PENDING";
  const isApproved = creatorStatus?.verificationStatus === "APPROVED";
  const isRejected = creatorStatus?.verificationStatus === "REJECTED";

  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-20 pb-10 px-4">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-8">Creator Dashboard</h1>

          {/* Verification Status */}
          {loadingStatus ? (
            <Card className="glass border-border/50 mb-8 animate-pulse">
              <CardContent className="py-8">
                <div className="h-6 w-48 bg-muted rounded mx-auto" />
              </CardContent>
            </Card>
          ) : (
            <Card className={`glass border-border/50 mb-8 ${
              isPending ? "border-amber-500/50" :
              isApproved ? "border-emerald-500/50" :
              "border-destructive/50"
            }`}>
              <CardContent className="py-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    {isPending && <Clock className="w-8 h-8 text-amber-500" />}
                    {isApproved && <CheckCircle className="w-8 h-8 text-emerald-500" />}
                    {isRejected && <AlertCircle className="w-8 h-8 text-destructive" />}
                    <div>
                      <h3 className="font-semibold text-lg">
                        {isPending && "Verification Pending"}
                        {isApproved && "Verified Creator"}
                        {isRejected && "Verification Rejected"}
                      </h3>
                      <p className="text-muted-foreground text-sm">
                        {isPending && "Your identity is being verified. This is simulated for demo."}
                        {isApproved && "You can now create content and receive payments."}
                        {isRejected && "Please contact support for more information."}
                      </p>
                    </div>
                  </div>

                  {/* Demo: Simulate verification */}
                  {isPending && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleSimulateVerification(true)}
                        className="text-emerald-500 border-emerald-500/50"
                      >
                        Approve (Demo)
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleSimulateVerification(false)}
                        className="text-destructive border-destructive/50"
                      >
                        Reject (Demo)
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {isApproved && (
            <Tabs defaultValue="create" className="space-y-6">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="create">Create Post</TabsTrigger>
                <TabsTrigger value="posts">My Posts</TabsTrigger>
                <TabsTrigger value="stats">Stats</TabsTrigger>
              </TabsList>

              {/* Create Post Tab */}
              <TabsContent value="create">
                <Card className="glass border-border/50">
                  <CardHeader>
                    <CardTitle>Create New Post</CardTitle>
                    <CardDescription>Share content with your fans</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleCreatePost} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="text">Content</Label>
                        <Textarea
                          id="text"
                          placeholder="What's on your mind?"
                          value={postText}
                          onChange={(e) => setPostText(e.target.value)}
                          rows={4}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Post Type</Label>
                          <Select value={postType} onValueChange={setPostType}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="PUBLIC">Public</SelectItem>
                              <SelectItem value="SUBSCRIBER">Subscribers Only</SelectItem>
                              <SelectItem value="PPV">Pay-Per-View</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {postType === "PPV" && (
                          <div className="space-y-2">
                            <Label htmlFor="price">Price ($)</Label>
                            <Input
                              id="price"
                              type="number"
                              min="1"
                              placeholder="5.00"
                              value={postPrice}
                              onChange={(e) => setPostPrice(e.target.value)}
                            />
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label>Media (optional)</Label>
                        <div
                          className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          {selectedFile ? (
                            <div className="flex items-center justify-center gap-2">
                              <Image className="w-5 h-5 text-primary" />
                              <span>{selectedFile.name}</span>
                            </div>
                          ) : (
                            <>
                              <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                              <p className="text-muted-foreground">
                                Click to upload image or video
                              </p>
                            </>
                          )}
                        </div>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*,video/*"
                          className="hidden"
                          onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                        />
                      </div>

                      <Button type="submit" className="w-full glow" disabled={creating}>
                        {creating ? "Creating..." : "Create Post"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Posts Tab */}
              <TabsContent value="posts">
                <div className="space-y-4">
                  {posts.length === 0 ? (
                    <Card className="glass border-border/50 text-center py-12">
                      <CardContent>
                        <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                        <p className="text-muted-foreground">No posts yet</p>
                      </CardContent>
                    </Card>
                  ) : (
                    posts.map((post) => (
                      <Card key={post.id} className={`glass border-border/50 ${post.disabled ? 'opacity-50' : ''}`}>
                        <CardContent className="py-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <p className="mb-2">{post.text || "(No text)"}</p>
                              <div className="flex items-center gap-2 flex-wrap">
                                <Badge variant={
                                  post.type === "PUBLIC" ? "secondary" :
                                  post.type === "SUBSCRIBER" ? "default" : "warning"
                                }>
                                  {post.type}
                                </Badge>
                                {post.priceCents && (
                                  <Badge variant="outline">${(post.priceCents / 100).toFixed(2)}</Badge>
                                )}
                                {post.disabled && (
                                  <Badge variant="destructive">Disabled</Badge>
                                )}
                                {post.type === "PPV" && post.unlockCount !== undefined && (
                                  <Badge variant="outline" className="text-emerald-500 border-emerald-500/50">
                                    {post.unlockCount} unlocks
                                  </Badge>
                                )}
                                {post.type === "PPV" && post.earnings !== undefined && post.earnings > 0 && (
                                  <Badge variant="outline" className="text-primary border-primary/50">
                                    ${(post.earnings / 100).toFixed(2)} earned
                                  </Badge>
                                )}
                              </div>
                            </div>
                            {post.mediaUrl && (
                              <img
                                src={`http://localhost:4000${post.mediaUrl}`}
                                alt="Post"
                                className="w-20 h-20 rounded-lg object-cover"
                              />
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </TabsContent>

              {/* Stats Tab */}
              <TabsContent value="stats">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="glass border-border/50">
                    <CardContent className="py-6 text-center">
                      <FileText className="w-8 h-8 mx-auto text-primary mb-2" />
                      <div className="text-3xl font-bold">{posts.length}</div>
                      <div className="text-muted-foreground">Posts</div>
                    </CardContent>
                  </Card>
                  <Card className="glass border-border/50">
                    <CardContent className="py-6 text-center">
                      <Users className="w-8 h-8 mx-auto text-primary mb-2" />
                      <div className="text-3xl font-bold">{creatorProfile?._count?.subscribers || 0}</div>
                      <div className="text-muted-foreground">Subscribers</div>
                    </CardContent>
                  </Card>
                  <Card className="glass border-border/50">
                    <CardContent className="py-6 text-center">
                      <DollarSign className="w-8 h-8 mx-auto text-primary mb-2" />
                      <div className="text-3xl font-bold">${((creatorProfile?.subscriptionPrice || 999) / 100).toFixed(2)}</div>
                      <div className="text-muted-foreground">Monthly Price</div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          )}

          {!isApproved && !loadingStatus && (
            <Card className="glass border-border/50 text-center py-12">
              <CardContent>
                <Sparkles className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">Complete Verification</h3>
                <p className="text-muted-foreground">
                  {isPending
                    ? "Please wait while your identity is being verified, or use the demo buttons above."
                    : "Your verification was not successful. Please try again or contact support."}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </>
  );
}

