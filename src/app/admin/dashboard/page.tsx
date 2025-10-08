'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Users, Clock, LogOut, Plus } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';

interface Site {
  id: string;
  name: string;
  address: string;
  managerName: string;
  managerPhone: string;
  _count: { checkins: number };
}

interface RecentCheckin {
  id: string;
  checkinTime: string;
  expectedCheckoutTime: string | null;
  actualCheckoutTime: string | null;
  status: string;
  contractor: { phone: string; name: string | null };
  site: { name: string };
}

export default function AdminDashboard() {
  const [sites, setSites] = useState<Site[]>([]);
  const [recentCheckins, setRecentCheckins] = useState<RecentCheckin[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin');
      return;
    }

    fetchDashboardData();
  }, [router]);

  const fetchDashboardData = async () => {
    try {
      const [sitesResponse, checkinsResponse] = await Promise.all([
        fetch('/api/admin/sites'),
        fetch('/api/admin/checkins/recent')
      ]);

      if (sitesResponse.ok) {
        const sitesData = await sitesResponse.json();
        setSites(sitesData);
      }

      if (checkinsResponse.ok) {
        const checkinsData = await checkinsResponse.json();
        setRecentCheckins(checkinsData);
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    router.push('/admin');
  };

  const handleManualCheckout = async (checkinId: string) => {
    try {
      const response = await fetch(`/api/admin/checkins/${checkinId}/checkout`, {
        method: 'POST',
      });

      if (response.ok) {
        fetchDashboardData(); // Refresh data
      } else {
        alert('Failed to check out contractor');
      }
    } catch (error) {
      alert('Network error. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const activeCheckins = recentCheckins.filter(c => c.status === 'checked_in');
  const totalCheckins = recentCheckins.length;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
            <button
              onClick={handleLogout}
              className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <Building2 className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total Sites</p>
                <p className="text-2xl font-bold text-gray-900">{sites.length}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Active Check-ins</p>
                <p className="text-2xl font-bold text-gray-900">{activeCheckins.length}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <Clock className="h-8 w-8 text-orange-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Today's Check-ins</p>
                <p className="text-2xl font-bold text-gray-900">{totalCheckins}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Sites */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-lg font-medium text-gray-900">Sites</h2>
              <Link
                href="/admin/sites/new"
                className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Site
              </Link>
            </div>
            <div className="divide-y divide-gray-200">
              {sites.map((site) => (
                <div key={site.id} className="px-6 py-4">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="text-sm font-medium text-gray-900">{site.name}</h3>
                      <p className="text-sm text-gray-500 mt-1">{site.address}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        Manager: {site.managerName} • {site.managerPhone}
                      </p>
                    </div>
                    <div className="ml-4 text-right">
                      <Link
                        href={`/admin/sites/${site.id}`}
                        className="text-sm text-blue-600 hover:text-blue-500"
                      >
                        View Details
                      </Link>
                      <p className="text-xs text-gray-500 mt-1">
                        {site._count.checkins} check-ins
                      </p>
                    </div>
                  </div>
                </div>
              ))}
              {sites.length === 0 && (
                <div className="px-6 py-8 text-center">
                  <Building2 className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No sites</h3>
                  <p className="mt-1 text-sm text-gray-500">Get started by creating a new site.</p>
                </div>
              )}
            </div>
          </div>

          {/* Recent Check-ins */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Recent Check-ins</h2>
            </div>
            <div className="divide-y divide-gray-200 max-h-96 overflow-y-auto">
              {recentCheckins.map((checkin) => (
                <div key={checkin.id} className="px-6 py-4">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="text-sm font-medium text-gray-900">
                        {checkin.contractor.name || checkin.contractor.phone}
                      </h3>
                      <p className="text-sm text-gray-500">{checkin.site.name}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        In: {format(new Date(checkin.checkinTime), 'MMM d, h:mm a')}
                        {checkin.expectedCheckoutTime && (
                          <span> • Expected Out: {format(new Date(checkin.expectedCheckoutTime), 'h:mm a')}</span>
                        )}
                        {checkin.actualCheckoutTime && (
                          <span> • Actual Out: {format(new Date(checkin.actualCheckoutTime), 'h:mm a')}</span>
                        )}
                      </p>
                    </div>
                    <div className="ml-4 flex items-center space-x-2">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        checkin.status === 'checked_in' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {checkin.status === 'checked_in' ? 'Active' : 'Completed'}
                      </span>
                      {checkin.status === 'checked_in' && (
                        <button
                          onClick={() => handleManualCheckout(checkin.id)}
                          className="text-xs text-blue-600 hover:text-blue-500"
                        >
                          Check Out
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {recentCheckins.length === 0 && (
                <div className="px-6 py-8 text-center">
                  <Clock className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No recent check-ins</h3>
                  <p className="mt-1 text-sm text-gray-500">Check-ins will appear here.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}