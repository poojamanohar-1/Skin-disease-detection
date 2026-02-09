'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';

interface PatientRecord {
  id: string;
  user_email: string;
  patient_name: string;
  age: number;
  gender: string;
  phone_number: string;
  medications: string;
  allergies: string;
  prediction: string;
  confidence: number;
  description: string;
  recommendations: string[];
  created_at: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [records, setRecords] = useState<PatientRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState<PatientRecord | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (!userData) {
      router.push('/login');
      return;
    }
    const parsed = JSON.parse(userData);
    setUser(parsed);
    loadRecords(parsed.email);
  }, [router]);

  const loadRecords = async (email: string) => {
    try {
      const { data, error } = await supabase
        .from('patient_records')
        .select('*')
        .eq('user_email', email)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRecords(data || []);
    } catch (error) {
      console.error('Failed to load records:', error);
    }
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this record?')) return;
    try {
      await supabase.from('patient_records').delete().eq('id', id);
      setRecords(prev => prev.filter(r => r.id !== id));
      if (selectedRecord?.id === id) setSelectedRecord(null);
    } catch (error) {
      console.error('Failed to delete record:', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    router.push('/login');
  };

  const getSeverityColor = (prediction: string) => {
    const lower = prediction.toLowerCase();
    if (lower.includes('no disease')) return 'bg-green-100 text-green-800';
    if (['melanoma', 'basal cell carcinoma'].some(t => lower.includes(t))) return 'bg-red-100 text-red-800';
    if (lower.includes('actinic keratosis')) return 'bg-orange-100 text-orange-800';
    return 'bg-blue-100 text-blue-800';
  };

  const getSeverityDot = (prediction: string) => {
    const lower = prediction.toLowerCase();
    if (lower.includes('no disease')) return 'bg-green-500';
    if (['melanoma', 'basal cell carcinoma'].some(t => lower.includes(t))) return 'bg-red-500';
    if (lower.includes('actinic keratosis')) return 'bg-orange-500';
    return 'bg-blue-500';
  };

  const filteredRecords = records.filter(r =>
    r.patient_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.prediction.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.phone_number.includes(searchQuery)
  );

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                📋 Patient Records Dashboard
              </h1>
              <p className="mt-1 text-sm text-gray-600">
                View and manage all previous analysis records
              </p>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push('/')}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium"
              >
                🔬 New Analysis
              </button>
              <button
                onClick={handleLogout}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-5">
            <p className="text-sm text-gray-500">Total Records</p>
            <p className="text-3xl font-bold text-gray-900">{records.length}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-5">
            <p className="text-sm text-gray-500">Diseases Detected</p>
            <p className="text-3xl font-bold text-red-600">
              {records.filter(r => !r.prediction.toLowerCase().includes('no disease')).length}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow p-5">
            <p className="text-sm text-gray-500">Healthy Results</p>
            <p className="text-3xl font-bold text-green-600">
              {records.filter(r => r.prediction.toLowerCase().includes('no disease')).length}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow p-5">
            <p className="text-sm text-gray-500">Unique Patients</p>
            <p className="text-3xl font-bold text-indigo-600">
              {new Set(records.map(r => r.phone_number)).size}
            </p>
          </div>
        </div>

        {/* Search */}
        <div className="mb-6">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by patient name, condition, or phone number..."
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900 bg-white shadow-sm"
          />
        </div>

        {loading ? (
          <div className="text-center py-16">
            <svg className="animate-spin h-10 w-10 text-indigo-600 mx-auto mb-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <p className="text-gray-500">Loading records...</p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="bg-white rounded-lg shadow-lg p-12 text-center">
            <svg className="mx-auto h-16 w-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-gray-500 text-lg">
              {searchQuery ? 'No records match your search.' : 'No analysis records yet. Start by analyzing a skin image.'}
            </p>
            {!searchQuery && (
              <button
                onClick={() => router.push('/')}
                className="mt-4 bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition-colors font-medium"
              >
                Start Analysis
              </button>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Patient</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Age/Gender</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Diagnosis</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredRecords.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className={`w-2.5 h-2.5 rounded-full mr-3 ${getSeverityDot(record.prediction)}`} />
                          <span className="text-sm font-medium text-gray-900">{record.patient_name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {record.age} / {record.gender}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {record.phone_number}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${getSeverityColor(record.prediction)}`}>
                          {record.prediction}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(record.created_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => setSelectedRecord(record)}
                            className="text-indigo-600 hover:text-indigo-900 text-sm font-medium"
                          >
                            View
                          </button>
                          <button
                            onClick={() => handleDelete(record.id)}
                            className="text-red-500 hover:text-red-700 text-sm font-medium"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Record Detail Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-8">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">{selectedRecord.patient_name}</h2>
                <p className="text-sm text-gray-500">
                  {new Date(selectedRecord.created_at).toLocaleDateString('en-IN', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
              <button
                onClick={() => setSelectedRecord(null)}
                className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
              >
                &times;
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Age</p>
                <p className="font-semibold text-gray-900">{selectedRecord.age}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Gender</p>
                <p className="font-semibold text-gray-900">{selectedRecord.gender}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Phone</p>
                <p className="font-semibold text-gray-900">{selectedRecord.phone_number}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Medications</p>
                <p className="font-semibold text-gray-900">{selectedRecord.medications}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3 col-span-2">
                <p className="text-xs text-gray-500">Allergies</p>
                <p className="font-semibold text-gray-900">{selectedRecord.allergies}</p>
              </div>
            </div>

            <div className="border-t pt-6 space-y-4">
              <div>
                <p className="text-sm text-gray-500 mb-1">Diagnosis</p>
                <span className={`inline-flex px-3 py-1 rounded-full text-sm font-semibold ${getSeverityColor(selectedRecord.prediction)}`}>
                  {selectedRecord.prediction}
                </span>
              </div>

              {!selectedRecord.prediction.toLowerCase().includes('no disease') && selectedRecord.confidence > 0 && (
                <div>
                  <p className="text-sm text-gray-500 mb-1">Confidence</p>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 bg-gray-200 rounded-full h-2.5">
                      <div className="bg-indigo-600 h-2.5 rounded-full" style={{ width: `${selectedRecord.confidence * 100}%` }} />
                    </div>
                    <span className="text-sm font-semibold text-gray-700">{(selectedRecord.confidence * 100).toFixed(1)}%</span>
                  </div>
                </div>
              )}

              <div>
                <p className="text-sm text-gray-500 mb-1">Description</p>
                <p className="text-gray-800 text-sm leading-relaxed">{selectedRecord.description}</p>
              </div>

              {selectedRecord.recommendations.length > 0 && (
                <div>
                  <p className="text-sm text-gray-500 mb-2">Recommendations</p>
                  <ul className="space-y-1.5">
                    {selectedRecord.recommendations.map((rec, idx) => (
                      <li key={idx} className="flex items-start text-sm">
                        <span className="text-indigo-600 mr-2">•</span>
                        <span className="text-gray-700">{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setSelectedRecord(null)}
                className="flex-1 bg-gray-100 text-gray-700 py-2.5 rounded-lg font-medium hover:bg-gray-200 transition-colors"
              >
                Close
              </button>
              <button
                onClick={() => handleDelete(selectedRecord.id)}
                className="px-6 py-2.5 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
              >
                Delete Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
