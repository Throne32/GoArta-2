'use client'

import AuthForm from '@/components/AuthForm';
import { safeEventReturnPath } from '@/lib/eventReturn';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  return <AuthForm initialMode="login" returnTo={safeEventReturnPath(typeof next === "string" ? next : null)} />;
}
