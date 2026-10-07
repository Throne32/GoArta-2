"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabaseClient } from "@/lib/supabaseClient";

export interface User {
  id: string;
  email: string;
  fname?: string;
  lname?: string;
  short_bio?: string;
  profile_pic?: string;
  phnumber?: string;
  countrycode?: string;
  role?: "traveler" | "organizer" | "admin";
}

type ProfileUpdates = Partial<Pick<User, "fname" | "lname" | "short_bio" | "profile_pic" | "phnumber" | "countrycode">>;

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (email: string, password: string, fname: string, lname: string, phnumber?: string) => Promise<{ success: boolean; error?: string; message?: string }>;
  logout: () => Promise<void>;
  socialLogin: (provider: "google" | "facebook") => Promise<{ success: boolean; error?: string }>;
  updateProfile: (updates: ProfileUpdates) => Promise<{ success: boolean; error?: string }>;
  resendConfirmationEmail: (email: string) => Promise<{ success: boolean; error?: string; message?: string }>;
  refreshProfile: () => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUserProfile = async (authId: string, email: string): Promise<User> => {
    const { data, error } = await supabaseClient.from("users").select("*").eq("id", authId).maybeSingle();
    if (error) throw new Error(error.message);
    return {
      id: authId,
      email,
      fname: data?.fname || "",
      lname: data?.lname || "",
      short_bio: data?.short_bio || "",
      profile_pic: data?.profile_pic || "",
      phnumber: data?.phnumber || "",
      countrycode: data?.countrycode || "+91",
      role: data?.role || "traveler",
    };
  };

  const refreshProfile = async () => {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session?.user) { setUser(null); return; }
    setUser(await fetchUserProfile(session.user.id, session.user.email || ""));
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const { data: { session } } = await supabaseClient.auth.getSession();
        if (!active) return;
        if (session?.user) setUser(await fetchUserProfile(session.user.id, session.user.email || ""));
        else setUser(null);
      } catch (error) {
        console.error("Unable to restore the authenticated profile:", error);
        if (active) setUser(null);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void init();

    const { data: listener } = supabaseClient.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(async () => {
        if (!active) return;
        if (!session?.user) { setUser(null); setIsLoading(false); return; }
        try { setUser(await fetchUserProfile(session.user.id, session.user.email || "")); }
        catch (error) { console.error("Unable to refresh the authenticated profile:", error); setUser(null); }
        finally { setIsLoading(false); }
      }, 0);
    });

    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  const updateProfile = async (updates: ProfileUpdates) => {
    if (!user) return { success: false, error: "No user logged in" };
    const allowedUpdates: ProfileUpdates = {
      fname: updates.fname,
      lname: updates.lname,
      short_bio: updates.short_bio,
      profile_pic: updates.profile_pic,
      phnumber: updates.phnumber,
      countrycode: updates.countrycode,
    };
    const sanitized = Object.fromEntries(Object.entries(allowedUpdates).filter(([, value]) => value !== undefined));
    const { error } = await supabaseClient.from("users").update(sanitized).eq("id", user.id);
    if (error) return { success: false, error: error.message };
    setUser((current) => current ? { ...current, ...sanitized } : current);
    return { success: true };
  };

  const login = async (email: string, password: string) => {
    try {
      const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
      if (error) return { success: false, error: error.message };
      if (!data.user) return { success: false, error: "Login failed" };
      setUser(await fetchUserProfile(data.user.id, data.user.email || ""));
      return { success: true };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "An unknown error occurred" };
    }
  };

  const signup = async (email: string, password: string, fname: string, lname: string, phnumber?: string) => {
    try {
      const { data, error } = await supabaseClient.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          data: { first_name: fname, last_name: lname, phone_number: phnumber || "" },
        },
      });
      if (error) return { success: false, error: error.message };
      if (!data.user) return { success: false, error: "Signup failed" };
      return { success: true, message: data.session ? "Your account is ready. You can continue now." : "Check your inbox and confirm your email before signing in." };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "An unknown error occurred" };
    }
  };

  const logout = async () => { await supabaseClient.auth.signOut(); setUser(null); };

  const socialLogin = async (provider: "google" | "facebook") => {
    const { data, error } = await supabaseClient.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/login`, skipBrowserRedirect: true },
    });
    if (error) return { success: false, error: error.message };
    if (!data.url) return { success: false, error: "The sign-in provider did not return a redirect URL." };
    window.location.assign(data.url);
    return { success: true };
  };

  const resendConfirmationEmail = async (email: string) => {
    const { error } = await supabaseClient.auth.resend({ type: "signup", email, options: { emailRedirectTo: `${window.location.origin}/login` } });
    return error ? { success: false, error: error.message } : { success: true, message: "Confirmation email has been resent." };
  };

  return <AuthContext.Provider value={{ user, login, signup, logout, socialLogin, updateProfile, resendConfirmationEmail, refreshProfile, isLoading }}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
