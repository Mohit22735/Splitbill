import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';
import { Trip } from '../../types';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Users, Calendar, ArrowRight, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { format } from 'date-fns';

export function TripList({ onSelectTrip }: { onSelectTrip: (trip: Trip) => void }) {
  const { user } = useAuth();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // New Trip state
  const [newTripName, setNewTripName] = useState('');
  const [newTripDesc, setNewTripDesc] = useState('');
  const [newTripCurrency, setNewTripCurrency] = useState('USD');

  const CURRENCIES = [
    { code: 'USD', label: 'US Dollar ($)' },
    { code: 'EUR', label: 'Euro (€)' },
    { code: 'GBP', label: 'Pound (£)' },
    { code: 'INR', label: 'Rupee (₹)' },
    { code: 'JPY', label: 'Yen (¥)' },
    { code: 'AUD', label: 'AUD ($)' },
    { code: 'CAD', label: 'CAD ($)' },
  ];

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'trips'),
      where('members', 'array-contains', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const tripList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Trip));
      setTrips(tripList);
      setLoading(false);
    });

    return unsubscribe;
  }, [user]);

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newTripName.trim()) return;

    try {
      await addDoc(collection(db, 'trips'), {
        name: newTripName,
        description: newTripDesc,
        ownerId: user.uid,
        members: [user.uid],
        manualMembers: [],
        currency: newTripCurrency,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setIsModalOpen(false);
      setNewTripName('');
      setNewTripDesc('');
      setNewTripCurrency('USD');
    } catch (error) {
      console.error('Error creating trip:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Your Trips</h1>
          <p className="text-gray-500 mt-1">Manage shared expenses for your travels.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl font-medium hover:bg-blue-700 transition-all active:scale-95 shadow-sm shadow-blue-200"
        >
          <Plus className="w-5 h-5" />
          <span>New Trip</span>
        </button>
      </div>

      {trips.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-gray-200 rounded-3xl p-12 text-center">
          <div className="bg-gray-50 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Calendar className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900">No trips yet</h3>
          <p className="text-gray-500 mt-1 max-w-xs mx-auto">Create a trip and invite friends to start splitting expenses.</p>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="mt-6 text-blue-600 font-medium hover:underline"
          >
            Start your first trip
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {trips.map((trip, index) => (
            <motion.div
              key={trip.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => onSelectTrip(trip)}
              className="group bg-white rounded-3xl p-6 border border-gray-200 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-500/5 transition-all cursor-pointer relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-6 opacity-0 group-hover:opacity-100 transition-opacity">
                <ArrowRight className="w-5 h-5 text-blue-600" />
              </div>
              
              <div className="flex items-center gap-2 mb-4">
                <div className="bg-gray-100 p-2 rounded-lg group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                  <Calendar className="w-5 h-5" />
                </div>
                <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                  {trip.createdAt?.toDate ? format(trip.createdAt.toDate(), 'MMM d, yyyy') : 'Recently'}
                </span>
              </div>

              <h3 className="text-xl font-bold text-gray-900 mb-2 truncate">{trip.name}</h3>
              <p className="text-gray-500 text-sm line-clamp-2 mb-6 h-10">
                {trip.description || 'No description provided.'}
              </p>

              <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100">
                <div className="flex items-center gap-1.5 text-gray-500">
                  <Users className="w-4 h-4" />
                  <span className="text-xs font-medium">{trip.members.length} members</span>
                </div>
                <div className="flex -space-x-2">
                  {trip.members.slice(0, 3).map((m, i) => (
                    <div key={i} className="w-6 h-6 rounded-full bg-gray-200 border-2 border-white" />
                  ))}
                  {trip.members.length > 3 && (
                    <div className="w-6 h-6 rounded-full bg-gray-100 border-2 border-white flex items-center justify-center text-[10px] font-bold text-gray-400">
                      +{trip.members.length - 3}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* New Trip Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white rounded-3xl p-8 w-full max-w-lg shadow-2xl shadow-gray-900/20"
            >
              <button 
                onClick={() => setIsModalOpen(false)}
                className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              <h2 className="text-2xl font-bold text-gray-900 mb-2">Create New Trip</h2>
              <p className="text-gray-500 mb-8">Set up a new space to track your shared expenses.</p>

              <form onSubmit={handleCreateTrip} className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Trip Name</label>
                  <input 
                    type="text" 
                    required
                    value={newTripName}
                    onChange={(e) => setNewTripName(e.target.value)}
                    placeholder="e.g. Summer in Tokyo 2024"
                    className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 text-gray-900 focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Primary Currency</label>
                  <select 
                    value={newTripCurrency}
                    onChange={(e) => setNewTripCurrency(e.target.value)}
                    className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 text-gray-900 focus:ring-2 focus:ring-blue-500 transition-all outline-none appearance-none"
                  >
                    {CURRENCIES.map(c => (
                      <option key={c.code} value={c.code}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Description (Optional)</label>
                  <textarea 
                    rows={3}
                    value={newTripDesc}
                    onChange={(e) => setNewTripDesc(e.target.value)}
                    placeholder="What's this trip about?"
                    className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 text-gray-900 focus:ring-2 focus:ring-blue-500 transition-all outline-none resize-none"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 px-6 py-4 rounded-2xl font-semibold text-gray-600 hover:bg-gray-100 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 bg-blue-600 text-white px-6 py-4 rounded-2xl font-semibold hover:bg-blue-700 transition-all active:scale-95"
                  >
                    Create Trip
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
