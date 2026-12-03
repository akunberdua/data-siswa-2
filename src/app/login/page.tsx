import React from 'react';
import AuthBackground from '@/components/AuthBackground';
import AuthCard from '@/components/AuthCard';

export default function LoginPage() {
  return (
    <AuthBackground>
      <AuthCard initialMode="login" />
    </AuthBackground>
  );
}
