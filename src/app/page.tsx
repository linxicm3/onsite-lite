import Link from "next/link";
import { Building2, Users, Shield, MessageSquare } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <Building2 className="mx-auto h-12 w-12 text-blue-600" />
          <h1 className="mt-6 text-3xl font-bold text-gray-900">
            Site Check-in System
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Choose your portal to continue
          </p>
        </div>
        
        <div className="space-y-4">
          <Link
            href="/chat"
            className="w-full flex items-center justify-center px-4 py-3 border border-transparent rounded-md shadow-sm text-base font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors"
          >
            <MessageSquare className="mr-2 h-5 w-5" />
            AI Assistant Chat
          </Link>
          
          <Link
            href="/contractor"
            className="w-full flex items-center justify-center px-4 py-3 border border-transparent rounded-md shadow-sm text-base font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
          >
            <Users className="mr-2 h-5 w-5" />
            Contractor Portal
          </Link>
          
          <Link
            href="/admin"
            className="w-full flex items-center justify-center px-4 py-3 border border-gray-300 rounded-md shadow-sm text-base font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
          >
            <Shield className="mr-2 h-5 w-5" />
            Admin Portal
          </Link>
        </div>
        
        <div className="text-center">
          <p className="text-xs text-gray-500">
            Try the new AI Assistant for natural language site management!
          </p>
        </div>
      </div>
    </div>
  );
}