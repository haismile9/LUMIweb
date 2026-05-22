'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { GoogleLogin, GoogleOAuthProvider, type CredentialResponse } from '@react-oauth/google';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuthStore } from '@/store/auth-store';

export default function LoginPage() {
  const router = useRouter();
  const loginUser = useAuthStore((state) => state.loginUser);
  const loginWithGoogleUser = useAuthStore((state) => state.loginWithGoogleUser);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      console.log('🔐 Logging in with email:', email);
      const result = await loginUser({ email, password });
      console.log('✅ Login successful:', result);
      console.log('👤 User role:', result.user?.role);
      
      // Login successful, redirect
      router.push('/');
    } catch (err: any) {
      console.error('❌ Login failed:', err);
      setError(err.message || 'Đã xảy ra lỗi trong quá trình đăng nhập');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
    setError('');

    if (!credentialResponse.credential) {
      setError('Không lấy được Google credential');
      return;
    }

    setLoading(true);
    try {
      await loginWithGoogleUser({ idToken: credentialResponse.credential });
      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Đăng nhập Google thất bại');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = () => {
    setError('Google login bị lỗi, vui lòng thử lại');
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12" style={{ backgroundColor: '#1800ad' }}>
      <Card className="w-full max-w-5xl overflow-hidden border-0 shadow-2xl">
        <div className="grid md:grid-cols-2">
          <div className="hidden md:block min-h-[640px] bg-white p-4 md:p-5">
            <div className="relative h-full overflow-hidden rounded-3xl">
              <Image
                src="/Banner_login.png"
                alt="LUMI Eyewear"
                fill
                className="object-cover"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-transparent" />
            </div>
          </div>

          <div className="bg-white p-6 md:p-10">
            <CardHeader className="space-y-1 px-0 pt-0">
              <CardTitle className="text-2xl font-bold text-center">Đăng nhập</CardTitle>
              <CardDescription className="text-center">
                Nhập email và mật khẩu để đăng nhập vào tài khoản của bạn
              </CardDescription>
            </CardHeader>

            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-4 px-0">
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="email@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={loading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Mật khẩu</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={loading}
                    minLength={6}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Link
                    href="/forgot-password"
                    className="text-sm text-blue-600 hover:underline"
                  >
                    Quên mật khẩu?
                  </Link>
                </div>
              </CardContent>

              <CardFooter className="flex flex-col space-y-4 px-0 pb-0">
                <Button
                  type="submit"
                  className="w-full"
                  disabled={loading}
                >
                  {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
                </Button>
                <div className="w-full flex items-center gap-2 text-xs text-gray-500">
                  <span className="h-px flex-1 bg-gray-200" />
                  <span>hoặc</span>
                  <span className="h-px flex-1 bg-gray-200" />
                </div>
                {googleClientId ? (
                  <GoogleOAuthProvider clientId={googleClientId}>
                    <div className="w-full flex justify-center">
                      <GoogleLogin
                        onSuccess={handleGoogleSuccess}
                        onError={handleGoogleError}
                        useOneTap
                        text="signin_with"
                      />
                    </div>
                  </GoogleOAuthProvider>
                ) : (
                  <p className="text-xs text-amber-700 text-center">
                    Thiếu NEXT_PUBLIC_GOOGLE_CLIENT_ID, chưa thể dùng đăng nhập Google.
                  </p>
                )}
                <div className="text-center text-sm text-gray-600">
                  Chưa có tài khoản?{' '}
                  <Link
                    href="/register"
                    className="text-blue-600 hover:underline font-medium"
                  >
                    Đăng ký ngay
                  </Link>
                </div>
              </CardFooter>
            </form>
          </div>
        </div>
      </Card>
    </div>
  );
}

