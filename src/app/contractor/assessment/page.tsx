'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle, XCircle, ArrowLeft, Clock } from 'lucide-react';
import Link from 'next/link';

const assessmentQuestions = [
  {
    id: 'ppe',
    question: 'Do you have all required Personal Protective Equipment (PPE)?',
    required: true,
  },
  {
    id: 'safety_briefing',
    question: 'Have you received a safety briefing for this site?',
    required: true,
  },
  {
    id: 'emergency_procedures',
    question: 'Are you familiar with emergency procedures?',
    required: true,
  },
  {
    id: 'tools_inspection',
    question: 'Have you inspected your tools and equipment?',
    required: true,
  },
  {
    id: 'health_check',
    question: 'Are you feeling well and fit for work?',
    required: true,
  },
];

export default function Assessment() {
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [expectedCheckoutTime, setExpectedCheckoutTime] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [site, setSite] = useState<any>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const siteId = searchParams.get('siteId');

  useEffect(() => {
    const contractorId = localStorage.getItem('contractorId');
    if (!contractorId || !siteId) {
      router.push('/contractor');
      return;
    }

    fetchSite();
  }, [router, siteId]);

  useEffect(() => {
    // Set default checkout time to end of workday (5 PM) - client-side only
    if (typeof window !== 'undefined') {
      setExpectedCheckoutTime('17:00');
    }
  }, []);

  const fetchSite = async () => {
    try {
      const response = await fetch(`/api/sites/${siteId}`);
      if (response.ok) {
        const data = await response.json();
        setSite(data);
      }
    } catch (error) {
      console.error('Failed to fetch site:', error);
    }
  };

  const handleAnswerChange = (questionId: string, answer: boolean) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const canProceed = () => {
    const allQuestionsAnswered = assessmentQuestions.every(q => 
      q.required ? answers[q.id] === true : true
    );
    return allQuestionsAnswered && expectedCheckoutTime && reason.trim();
  };

  const handleSubmit = async () => {
    if (!canProceed()) {
      alert('All safety requirements must be met, checkout time must be set, and reason for visit must be provided before proceeding.');
      return;
    }

    // Validate checkout time is after current time and on same day
    const [hours, minutes] = expectedCheckoutTime.split(':');
    const checkoutDateTime = new Date();
    checkoutDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    
    const now = new Date();
    if (checkoutDateTime <= now) {
      alert('Expected checkout time must be later than current time.');
      return;
    }

    if (checkoutDateTime.toDateString() !== now.toDateString()) {
      alert('Expected checkout must be on the same day.');
      return;
    }

    setLoading(true);
    const contractorId = localStorage.getItem('contractorId');

    try {
      const response = await fetch('/api/contractor/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contractorId,
          siteId,
          assessmentAnswers: answers,
          expectedCheckoutTime: checkoutDateTime.toISOString(),
          reason: reason.trim(),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        router.push(`/contractor/checkin-success?checkinId=${data.checkinId}`);
      } else {
        const errorData = await response.json();
        alert(errorData.error || 'Failed to check in. Please try again.');
      }
    } catch (error) {
      alert('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!site) {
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
        <div className="mb-6">
          <Link href="/contractor/sites" className="inline-flex items-center text-blue-600 hover:text-blue-500 mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Sites
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Safety Assessment</h1>
          <p className="text-sm text-gray-600 mt-1">
            Complete this assessment before accessing {site.name}
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <h3 className="font-medium text-gray-900">{site.name}</h3>
          <p className="text-sm text-gray-500 mt-1">{site.address}</p>
        </div>

        <div className="space-y-4 mb-6">
          {assessmentQuestions.map((question) => (
            <div key={question.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <h3 className="font-medium text-gray-900 mb-3">
                {question.question}
                {question.required && <span className="text-red-500 ml-1">*</span>}
              </h3>
              <div className="flex space-x-4">
                <button
                  onClick={() => handleAnswerChange(question.id, true)}
                  className={`flex items-center px-4 py-2 rounded-md border transition-colors ${
                    answers[question.id] === true
                      ? 'bg-green-50 border-green-300 text-green-700'
                      : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Yes
                </button>
                <button
                  onClick={() => handleAnswerChange(question.id, false)}
                  className={`flex items-center px-4 py-2 rounded-md border transition-colors ${
                    answers[question.id] === false
                      ? 'bg-red-50 border-red-300 text-red-700'
                      : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <XCircle className="mr-2 h-4 w-4" />
                  No
                </button>
              </div>
            </div>
          ))}
          
          {/* Expected Checkout Time */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <h3 className="font-medium text-gray-900 mb-3 flex items-center">
              <Clock className="mr-2 h-5 w-5" />
              Expected Checkout Time (same day) *
            </h3>
            <input
              type="time"
              value={expectedCheckoutTime}
              onChange={(e) => setExpectedCheckoutTime(e.target.value)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              required
            />
            <p className="text-xs text-gray-500 mt-2">
              Set your expected checkout time for today's work
            </p>
          </div>

          {/* Reason for Visit */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <h3 className="font-medium text-gray-900 mb-3">
              Reason for Visit *
            </h3>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Describe the purpose of your visit (e.g., maintenance, inspection, construction work, etc.)"
              rows={3}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 resize-none"
              required
            />
            <p className="text-xs text-gray-500 mt-2">
              Briefly explain why you're visiting this site today
            </p>
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={!canProceed() || loading}
          className="w-full py-3 px-4 border border-transparent rounded-md shadow-sm text-base font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Checking In...' : 'Check In to Site'}
        </button>

        {!canProceed() && (Object.keys(answers).length > 0 || expectedCheckoutTime || reason) && (
          <p className="mt-2 text-sm text-red-600 text-center">
            All safety requirements must be met, checkout time must be set, and reason for visit must be provided before you can access the site.
          </p>
        )}
      </div>
    </div>
  );
}