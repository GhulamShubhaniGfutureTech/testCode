"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { subscribeToChannel } from "@/lib/ably";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bell, X, Check, Sparkles, Unlock, UserPlus, AlertTriangle } from "lucide-react";

interface Notification {
  id: string;
  type: "new-post" | "ppv-unlocked" | "new-subscriber" | "ppv-sale" | "subscription-success" | "admin-action";
  message: string;
  data?: any;
  timestamp: Date;
  read: boolean;
}

export function NotificationBell() {
  const { user, token } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!token || !user) return;

    // Subscribe to global posts channel for new posts
    const unsubPosts = subscribeToChannel(
      "posts",
      "new-post",
      (message) => {
        // Don't notify for your own posts
        if (message.data?.creatorId === user.id) return;
        
        addNotification({
          type: "new-post",
          message: "New post from a creator you follow!",
          data: message.data,
        });
      },
      token
    );

    // Subscribe to user-specific channel
    const unsubUser = subscribeToChannel(
      `user:${user.id}`,
      "subscription-success",
      (message) => {
        addNotification({
          type: "subscription-success",
          message: `You subscribed to ${message.data?.creatorName || "a creator"}!`,
          data: message.data,
        });
      },
      token
    );

    const unsubPPV = subscribeToChannel(
      `user:${user.id}`,
      "ppv-unlocked",
      (message) => {
        addNotification({
          type: "ppv-unlocked",
          message: "Content unlocked successfully!",
          data: message.data,
        });
      },
      token
    );

    // For creators - subscribe to their channel
    if (user.role === "CREATOR") {
      const unsubCreator = subscribeToChannel(
        `creator:${user.id}`,
        "new-subscriber",
        (message) => {
          addNotification({
            type: "new-subscriber",
            message: "You have a new subscriber! 🎉",
            data: message.data,
          });
        },
        token
      );

      const unsubPPVSale = subscribeToChannel(
        `creator:${user.id}`,
        "ppv-sale",
        (message) => {
          addNotification({
            type: "ppv-sale",
            message: `PPV content sold for $${((message.data?.amount || 0) / 100).toFixed(2)}!`,
            data: message.data,
          });
        },
        token
      );

      return () => {
        unsubPosts?.();
        unsubUser?.();
        unsubPPV?.();
        unsubCreator?.();
        unsubPPVSale?.();
      };
    }

    // For admins - subscribe to admin channel
    if (user.role === "ADMIN") {
      const unsubAdmin = subscribeToChannel(
        "admin",
        "creator-approved",
        (message) => {
          addNotification({
            type: "admin-action",
            message: `Creator ${message.data?.email} has been approved`,
            data: message.data,
          });
        },
        token
      );

      return () => {
        unsubPosts?.();
        unsubUser?.();
        unsubPPV?.();
        unsubAdmin?.();
      };
    }

    return () => {
      unsubPosts?.();
      unsubUser?.();
      unsubPPV?.();
    };
  }, [token, user]);

  const addNotification = (notification: Omit<Notification, "id" | "timestamp" | "read">) => {
    const newNotification: Notification = {
      ...notification,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date(),
      read: false,
    };
    setNotifications((prev) => [newNotification, ...prev].slice(0, 20)); // Keep last 20
  };

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const clearAll = () => {
    setNotifications([]);
    setIsOpen(false);
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "new-post":
        return <Sparkles className="w-4 h-4 text-pink-500" />;
      case "ppv-unlocked":
        return <Unlock className="w-4 h-4 text-green-500" />;
      case "new-subscriber":
        return <UserPlus className="w-4 h-4 text-blue-500" />;
      case "ppv-sale":
        return <Sparkles className="w-4 h-4 text-yellow-500" />;
      case "subscription-success":
        return <Check className="w-4 h-4 text-green-500" />;
      case "admin-action":
        return <AlertTriangle className="w-4 h-4 text-orange-500" />;
      default:
        return <Bell className="w-4 h-4" />;
    }
  };

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) markAllRead();
        }}
        className="relative"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <Badge 
            className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs animate-pulse"
            variant="destructive"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </Badge>
        )}
      </Button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)}
          />
          
          {/* Dropdown */}
          <Card className="absolute right-0 top-12 w-80 z-50 glass border-border/50 shadow-xl">
            <CardContent className="p-0">
              <div className="flex items-center justify-between p-3 border-b border-border/50">
                <h3 className="font-semibold">Notifications</h3>
                {notifications.length > 0 && (
                  <Button variant="ghost" size="sm" onClick={clearAll}>
                    Clear all
                  </Button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-muted-foreground">
                    <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No notifications yet</p>
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`p-3 border-b border-border/30 hover:bg-muted/50 transition-colors ${
                        !notification.read ? "bg-primary/5" : ""
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5">
                          {getNotificationIcon(notification.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm">{notification.message}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {formatTimeAgo(notification.timestamp)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function formatTimeAgo(date: Date): string {
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
  
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

