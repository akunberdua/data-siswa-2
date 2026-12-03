import React from 'react';
import AuthBackground from '@/components/AuthBackground';
import AuthCard from '@/components/AuthCard';

export default function RegisterPage() {
  return (
    <AuthBackground>
      <AuthCard initialMode="register" />
    </AuthBackground>
  );
}
