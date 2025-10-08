'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Building2, Users, Clock, MapPin, Phone, User } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';

interface Site {
  id: string;
  name: string;
  address: string;
  managerName: string;
  managerPhone: string;
  createdAt: string;
  updatedAt: string;
}

interface Checkin {
  id: string;
  checkinTime: string;
  expectedCheckoutTime: string | null;
  actualCheckoutTime: string | null;
  status: string;
  contractor: {
    phone: string;
    name: string | null;
  };
}

export default function SiteDetails() {
  const [site, setSite] = useState<Site | null>(null);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
  const router = useRouter();
  const params = useParams();
  const siteId = params.id as string;

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin');
      return;
    }

    if (siteId) {
      fetchSiteDetails();
    }
  }, [router, siteId]);

  const fetchSiteDetails = async () => {
    try {
      const [siteResponse, checkinsResponse] = await Promise.all([
        fetch(`/api/sites/${siteId}`),
        fetch(`/api/admin/sites/${siteId}/checkins`)
      ]);

      if (siteResponse.ok) {
        const siteData = await siteResponse.json();
        setSite(siteData);
      }

      if (checkinsResponse.ok) {
        const checkinsData = await checkinsResponse.json();
        setCheckins(checkinsData);
      }
    } catch (error) {
      console.error('Failed to fetch site details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleManualCheckout = async (checkinId: string) => {
    setCheckoutLoading(checkinId);
    
    try {
      const response = await fetch(`/api/admin/checkins/${checkinId}/checkout`, {
        method: 'POST',
      });

      if (response.ok) {
        fetchSiteDetails(); // Refresh data
      } else {
        alert('Failed to check out contractor');
      }
    } catch (error) {
      alert('Network error. Please try again.');
    } finally {
      setCheckoutLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading site details...</p>
        </div>
      </div>
    );
  }

  if (!site) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center py-4">
              <Link
                href="/admin/dashboard"
                className="inline-flex items-center text-blue-600 hover:text-blue-500 mr-4"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Dashboard
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">Site Not Found</h1>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <Building2 className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Site not found</h3>
            <p className="mt-1 text-sm text-gray-500">The requested site could not be found.</p>
          </div>
        </div>
      </div>
    );
  }

  const activeCheckins = checkins.filter(c => c.status === 'checked_in');
  const completedCheckins = checkins.filter(c => c.status === 'checked_out');

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center py-4">
            <Link
              href="/admin/dashboard"
              className="inline-flex items-center text-blue-600 hover:text-blue-500 mr-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">{site.name}</h1>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Site Information */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
          <div className="flex items-center mb-4">
            <Building2 className="h-8 w-8 text-blue-600 mr-3" />
            <h2 className="text-xl font-semibold text-gray-900">Site Information</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-start">
                <MapPin className="h-5 w-5 text-gray-400 mt-1 mr-3 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-gray-500">Address</p>
                  <p className="text-gray-900">{site.address}</p>
                </div>
              </div>
              
              <div className="flex items-start">
                <User className="h-5 w-5 text-gray-400 mt-1 mr-3 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-gray-500">Site Manager</p>
                  <p className="text-gray-900">{site.managerName}</p>
                </div>
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-start">
                <Phone className="h-5 w-5 text-gray-400 mt-1 mr-3 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-gray-500">Manager Phone</p>
                  <p className="text-gray-900">{site.managerPhone}</p>
                </div>
              </div>
              
              <div className="flex items-start">
                <Clock className="h-5 w-5 text-gray-400 mt-1 mr-3 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-gray-500">Created</p>
                  <p className="text-gray-900">{format(new Date(site.createdAt), 'MMM d, yyyy')}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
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
              <Clock className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total Check-ins</p>
                <p className="text-2xl font-bold text-gray-900">{checkins.length}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <Building2 className="h-8 w-8 text-orange-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Completed Today</p>
                <p className="text-2xl font-bold text-gray-900">{completedCheckins.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Active Check-ins */}
        {activeCheckins.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900 flex items-center">
                <Users className="mr-2 h-5 w-5 text-green-600" />
                Active Check-ins ({activeCheckins.length})
              </h2>
            </div>
            <div className="divide-y divide-gray-200">
              {activeCheckins.map((checkin) => (
                <div key={checkin.id} className="px-6 py-4">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="text-sm font-medium text-gray-900">
                        {checkin.contractor.name || checkin.contractor.phone}
                      </h3>
                      <p className="text-xs text-gray-500 mt-1">
                        In: {format(new Date(checkin.checkinTime), 'MMM d, h:mm a')}
                        {checkin.expectedCheckoutTime && (
                          <span> • Expected Out: {format(new Date(checkin.expectedCheckoutTime), 'h:mm a')}</span>
                        )}
                      </p>
                    </div>
                    <div className="ml-4 flex items-center space-x-2">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Active
                      </span>
                      <button
                        onClick={() => handleManualCheckout(checkin.id)}
                        disabled={checkoutLoading === checkin.id}
                        className="text-xs text-blue-600 hover:text-blue-500 disabled:opacity-50"
                      >
                        {checkoutLoading === checkin.id ? 'Checking Out...' : 'Check Out'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Check-ins */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900 flex items-center">
              <Clock className="mr-2 h-5 w-5 text-blue-600" />
              All Check-ins ({checkins.length})
            </h2>
          </div>
          <div className="divide-y divide-gray-200 max-h-96 overflow-y-auto">
            {checkins.map((checkin) => (
              <div key={checkin.id} className="px-6 py-4">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="text-sm font-medium text-gray-900">
                      {checkin.contractor.name || checkin.contractor.phone}
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">
                      In: {format(new Date(checkin.checkinTime), 'MMM d, h:mm a')}
                      {checkin.expectedCheckoutTime && (
                        <span> • Expected Out: {format(new Date(checkin.expectedCheckoutTime), 'h:mm a')}</span>
                      )}
                      {checkin.actualCheckoutTime && (
                        <span> • Actual Out: {format(new Date(checkin.actualCheckoutTime), 'h:mm a')}</span>
                      )}
                    </p>
                  </div>
                  <div className="ml-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      checkin.status === 'checked_in' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {checkin.status === 'checked_in' ? 'Active' : 'Completed'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            {checkins.length === 0 && (
              <div className="px-6 py-8 text-center">
                <Clock className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No check-ins yet</h3>
                <p className="mt-1 text-sm text-gray-500">Check-ins for this site will appear here.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}