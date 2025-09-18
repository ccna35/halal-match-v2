import React, { useEffect, useMemo } from "react";
import { useToast } from "./Toaster";
import { getSocket } from "../socket";

export default function Notifications() {
  const { push: toast } = useToast();
  const userId = Number(localStorage.getItem("userId") || 0);
  const socket = useMemo(() => (userId ? getSocket(userId) : null), [userId]);

  useEffect(() => {
    if (!socket) return;

    const onLiked = (p: any) => {
      const who = p?.byName || "Someone";
      toast({ title: "New like", description: `${who} liked you` });
    };
    const onMatched = (p: any) => {
      const who = p?.withName || "someone";
      toast({ title: "It's a match!", description: `You matched with ${who}` });
    };
    const onMsg = (p: any) => {
      const who = p?.fromName || "someone";
      const preview =
        (p?.body || "").slice(0, 80) + ((p?.body || "").length > 80 ? "…" : "");
      toast({ title: `New message from ${who}`, description: preview });
    };
    const onProfileVisit = (p: any) => {
      const who = p?.byName || "someone";
      toast({
        title: "Profile visit",
        description: `${who} visited your profile`,
      });
    };

    socket.on("liked", onLiked);
    socket.on("matched", onMatched);
    socket.on("message", onMsg);
    socket.on("profile_visit", onProfileVisit);
    return () => {
      socket.off("liked", onLiked);
      socket.off("matched", onMatched);
      socket.off("message", onMsg);
      socket.off("profile_visit", onProfileVisit);
    };
  }, [socket, toast]);

  return null;
}
