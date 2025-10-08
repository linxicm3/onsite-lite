'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle, Clock, Home, LogOut } from 'lucide-react';
import { format } from 'date-fns';

export default function CheckinSuccess() {
  const [checkin, setCheckin] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const checkinId = searchParams.get('checkinId');

  useEffect(() => {
    const contractorId = localStorage.getItem('contractorId');
    if (!contractorId || !checkinId) {
      router.push('/contractor');
      return;
    }

    fetchCheckin();
  }, [router, checkinId]);

  const fetchCheckin = async () => {
    try {
      const response = await fetch(`/api/contractor/checkin/${checkinId}`);
      if (response.ok) {
        const data = await response.json();
        setCheckin(data);
      }
    } catch (error) {
      console.error('Failed to fetch checkin:', error);
    }
  };

  const handleActualCheckout = async () => {
    setLoading(true);

    try {
      const response = await fetch(`/api/contractor/checkout/${checkinId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkoutTime: new Date().toISOString() }),
      });

      if (response.ok) {
        alert('Successfully checked out!');
        router.push('/contractor/sites');
      } else {
        alert('Failed to check out. Please try again.');
      }
    } catch (error) {
      alert('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!checkin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-md mx-auto">
        <div className="text-center mb-8">
          <CheckCircle className="mx-auto h-16 w-16 text-green-600" />
          <h1 className="mt-4 text-2xl font-bold text-gray-900">
            Successfully Checked In!
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            You are now checked in to {checkin.site.name}
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <div className="space-y-3">
            <div>
              <span className="text-sm font-medium text-gray-500">Site:</span>
              <p className="text-gray-900">{checkin.site.name}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Address:</span>
              <p className="text-gray-900">{checkin.site.address}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Check-in Time:</span>
              <p className="text-gray-900">
                {format(new Date(checkin.checkinTime), 'MMM d, yyyy h:mm a')}
              </p>
            </div>
            {checkin.expectedCheckoutTime && (
              <div>
                <span className="text-sm font-medium text-gray-500">Expected Checkout:</span>
                <p className="text-gray-900">
                  {format(new Date(checkin.expectedCheckoutTime), 'h:mm a')}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <h3 className="font-medium text-gray-900 mb-4 flex items-center">
            <Clock className="mr-2 h-5 w-5" />
            Work Status
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-md">
              <div>
                <p className="text-sm font-medium text-green-800">Currently Checked In</p>
                <p className="text-xs text-green-600">
                  Expected checkout: {checkin.expectedCheckoutTime && format(new Date(checkin.expectedCheckoutTime), 'h:mm a')}
                </p>
              </div>
              <div className="h-3 w-3 bg-green-500 rounded-full animate-pulse"></div>
            </div>
            
            <button
              onClick={handleActualCheckout}
              disabled={loading}
              className="w-full py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 flex items-center justify-center"
            >
              <LogOut className="mr-2 h-4 w-4" />
              {loading ? 'Checking Out...' : 'Check Out Now'}
            </button>
            <p className="text-xs text-gray-500 text-center">
              Click when you're ready to leave the site
            </p>
          </div>
        </div>

        <button
          onClick={() => router.push('/contractor/sites')}
          className="w-full flex items-center justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          <Home className="mr-2 h-4 w-4" />
          Back to Sites
        </button>
      </div>
    </div>
  );
}