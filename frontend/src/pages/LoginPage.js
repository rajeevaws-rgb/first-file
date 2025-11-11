import React, { useState, useContext } from 'react';
import { AuthContext, API } from '@/App';
import axios from 'axios';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Sprout, Loader2 } from 'lucide-react';

const LoginPage = () => {
  const { login } = useContext(AuthContext);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState('phone');
  const [loading, setLoading] = useState(false);

  const sendOTP = async () => {
    if (!phone || phone.length < 10) {
      toast.error('Please enter a valid phone number');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/send-otp`, {
        phone_e164: '+91' + phone
      });
      toast.success('OTP sent! Use: 123456');
      setStep('otp');
    } catch (error) {
      toast.error('Failed to send OTP');
    }
    setLoading(false);
  };

  const verifyOTP = async () => {
    if (!otp) {
      toast.error('Please enter OTP');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/verify-otp`, {
        phone_e164: '+91' + phone,
        otp: otp
      });
      login(response.data.user, response.data.token);
      toast.success('Login successful!');
    } catch (error) {
      toast.error('Invalid OTP');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-green-50 p-4">
      <Card className="w-full max-w-md shadow-xl" data-testid="login-card">
        <CardHeader className="text-center space-y-3">
          <div className="mx-auto w-16 h-16 bg-gradient-to-br from-green-500 to-blue-600 rounded-2xl flex items-center justify-center">
            <Sprout className="w-8 h-8 text-white" />
          </div>
          <CardTitle className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Smart Grounds OS</CardTitle>
          <CardDescription>Inventory • Fertilizer • Maintenance Management</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {step === 'phone' ? (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium">Phone Number</label>
                <div className="flex">
                  <div className="flex items-center px-3 bg-gray-100 border border-r-0 border-gray-300 rounded-l-lg text-sm font-medium">+91</div>
                  <Input
                    type="tel"
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    className="rounded-l-none"
                    data-testid="phone-input"
                    onKeyPress={(e) => e.key === 'Enter' && sendOTP()}
                  />
                </div>
              </div>
              <Button onClick={sendOTP} disabled={loading} className="w-full" data-testid="send-otp-btn">
                {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Sending...</> : 'Send OTP'}
              </Button>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium">Enter OTP</label>
                <Input
                  type="text"
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  data-testid="otp-input"
                  onKeyPress={(e) => e.key === 'Enter' && verifyOTP()}
                />
                <p className="text-xs text-gray-500">OTP sent to +91 {phone}</p>
              </div>
              <div className="space-y-2">
                <Button onClick={verifyOTP} disabled={loading} className="w-full" data-testid="verify-otp-btn">
                  {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Verifying...</> : 'Verify & Login'}
                </Button>
                <Button variant="outline" onClick={() => setStep('phone')} className="w-full" data-testid="back-btn">
                  Change Phone Number
                </Button>
              </div>
            </>
          )}
          <div className="pt-4 border-t">
            <p className="text-xs text-center text-gray-500">Demo OTP: <strong>123456</strong></p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default LoginPage;