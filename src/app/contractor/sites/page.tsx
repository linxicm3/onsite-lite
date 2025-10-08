'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, Clock, ArrowLeft, LogOut, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';

interface Site {
  id: string;
  name: string;
  address: string;
  managerName: string;
  managerPhone: string;
}

interface ActiveCheckin {
  id: string;
  checkinTime: string;
  expectedCheckoutTime: string | null;
  site: Site;
}

export default function SiteSelection() {
  const [sites, setSites] = useState<Site[]>([]);
  const [activeCheckin, setActiveCheckin] = useState<ActiveCheckin | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const contractorId = localStorage.getItem('contractorId');
    if (!contractorId) {
      router.push('/contractor');
      return;
    }

    checkContractorStatus();
  }, [router]);

  const checkContractorStatus = async () => {
    const contractorId = localStorage.getItem('contractorId');
    
    try {
      // Check if contractor has active check-in
      const statusResponse = await fetch('/api/contractor/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contractorId }),
      });

      if (statusResponse.ok) {
        const statusData = await statusResponse.json();
        
        if (statusData.hasActiveCheckin) {
          setActiveCheckin(statusData.activeCheckin);
        } else {
          // No active check-in, fetch sites for selection
          fetchSites();
        }
      }
    } catch (error) {
      console.error('Failed to check contractor status:', error);
      fetchSites(); // Fallback to site selection
    } finally {
      setLoading(false);
    }
  };

  const fetchSites = async () => {
    try {
      const response = await fetch('/api/sites');
      if (response.ok) {
        const data = await response.json();
        setSites(data);
      }
    } catch (error) {
      console.error('Failed to fetch sites:', error);
    }
  };

  const handleSiteSelect = (siteId: string) => {
    router.push(`/contractor/assessment?siteId=${siteId}`);
  };

  const handleCheckout = async () => {
    if (!activeCheckin) return;

    setCheckoutLoading(true);

    try {
      const response = await fetch(`/api/contractor/checkout/${activeCheckin.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkoutTime: new Date().toISOString() }),
      });

      if (response.ok) {
        alert('Successfully checked out!');
        setActiveCheckin(null);
        fetchSites(); // Show sites again for potential new check-in
      } else {
        alert('Failed to check out. Please try again.');
      }
    } catch (error) {
      alert('Network error. Please try again.');
    } finally {
      setCheckoutLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Show active check-in status if contractor is already checked in
  if (activeCheckin) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-md mx-auto">
          <div className="mb-6">
            <Link href="/contractor" className="inline-flex items-center text-blue-600 hover:text-blue-500 mb-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">Currently Checked In</h1>
            <p className="text-sm text-gray-600">You are currently at a work site</p>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
            <div className="flex items-center mb-4">
              <CheckCircle className="h-8 w-8 text-green-600 mr-3" />
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Active Check-in</h2>
                <div className="flex items-center mt-1">
                  <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse mr-2"></div>
                  <span className="text-sm text-green-600">On Site</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <span className="text-sm font-medium text-gray-500">Site:</span>
                <p className="text-gray-900">{activeCheckin.site.name}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Address:</span>
                <p className="text-gray-900">{activeCheckin.site.address}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Check-in Time:</span>
                <p className="text-gray-900">
                  {format(new Date(activeCheckin.checkinTime), 'MMM d, yyyy h:mm a')}
                </p>
              </div>
              {activeCheckin.expectedCheckoutTime && (
                <div>
                  <span className="text-sm font-medium text-gray-500">Expected Checkout:</span>
                  <p className="text-gray-900">
                    {format(new Date(activeCheckin.expectedCheckoutTime), 'h:mm a')}
                  </p>
                </div>
              )}
            </div>
          </div>

          <button
            onClick={handleCheckout}
            disabled={checkoutLoading}
            className="w-full py-3 px-4 border border-transparent rounded-md shadow-sm text-base font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 flex items-center justify-center"
          >
            <LogOut className="mr-2 h-5 w-5" />
            {checkoutLoading ? 'Checking Out...' : 'Check Out Now'}
          </button>

          <p className="mt-3 text-xs text-gray-500 text-center">
            Click when you're ready to leave the site
          </p>
        </div>
      </div>
    );
  }

  // Show site selection if no active check-in
  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-md mx-auto">
        <div className="mb-6">
          <Link href="/contractor" className="inline-flex items-center text-blue-600 hover:text-blue-500 mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Select Site</h1>
          <p className="text-sm text-gray-600">Choose the site you're visiting today</p>
        </div>

        <div className="space-y-4">
          {sites.map((site) => (
            <button
              key={site.id}
              onClick={() => handleSiteSelect(site.id)}
              className="w-full p-4 bg-white rounded-lg shadow-sm border border-gray-200 hover:border-blue-300 hover:shadow-md transition-all text-left"
            >
              <div className="flex items-start space-x-3">
                <MapPin className="h-5 w-5 text-blue-600 mt-1 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-gray-900 truncate">{site.name}</h3>
                  <p className="text-sm text-gray-500 mt-1">{site.address}</p>
                  <div className="mt-2 text-xs text-gray-400">
                    Manager: {site.managerName} • {site.managerPhone}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>

        {sites.length === 0 && !loading && (
          <div className="text-center py-12">
            <MapPin className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No sites available</h3>
            <p className="mt-1 text-sm text-gray-500">Contact your administrator to add sites.</p>
          </div>
        )}
      </div>
    </div>
  );
}