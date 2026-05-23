import { useState } from 'react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { Navbar } from './components/layout/Navbar';
import { TripList } from './components/trips/TripList';
import { TripDetail } from './components/trips/TripDetail';
import { BlogList } from './components/blogs/BlogList';
import { Trip } from './types';
import { motion, AnimatePresence } from 'motion/react';
import { Compass, Sparkles } from 'lucide-react';

function AppContent() {
  const { user, loading, signIn } = useAuth();
  const [activeTab, setActiveTab] = useState('trips');
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <motion.div 
          animate={{ scale: [1, 1.1, 1], rotate: [0, 180, 360] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="bg-blue-600 p-4 rounded-[2rem] shadow-2xl shadow-blue-500/20"
        >
          <Compass className="w-10 h-10 text-white" />
        </motion.div>
      </div>
    );
  }

  if (!user && activeTab !== 'blogs') {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-blue-50 via-white to-white">
        <div className="max-w-xl text-center">
          <motion.div 
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center gap-2 bg-blue-50 text-blue-600 px-4 py-2 rounded-full font-bold text-xs uppercase tracking-widest mb-8 border border-blue-100"
          >
            <Sparkles className="w-4 h-4 text-blue-400" />
            Empowering Your Adventures
          </motion.div>
          
          <h1 className="text-6xl font-black text-gray-900 tracking-tighter mb-6 leading-[0.9]">
            Splitting costs, <br />
            <span className="text-blue-600">without the stress.</span>
          </h1>
          
          <p className="text-xl text-gray-500 mb-10 leading-relaxed font-medium">
            The ultimate tool for travel buddies and shared living. Real-time expense logging, simplified settlements, and collective trip logs.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button 
              onClick={() => signIn()}
              className="bg-gray-900 text-white px-10 py-5 rounded-[2rem] text-xl font-bold hover:bg-black transition-all active:scale-95 shadow-2xl shadow-gray-900/20 flex items-center justify-center gap-3"
            >
              Start Your Journey
              <motion.div
                animate={{ x: [0, 5, 0] }}
                transition={{ repeat: Infinity, duration: 1.5 }}
              >
                →
              </motion.div>
            </button>
            <button 
              onClick={() => setActiveTab('blogs')}
              className="bg-white border-2 border-gray-100 text-gray-600 px-10 py-5 rounded-[2rem] text-xl font-bold hover:border-gray-200 transition-all active:scale-95 flex items-center justify-center gap-3"
            >
              Read Travel Logs
            </button>
          </div>

          <div className="mt-20 grid grid-cols-2 md:grid-cols-3 gap-8 opacity-40 grayscale">
            <div className="flex flex-col items-center gap-2">
              <span className="text-2xl font-black">100k+</span>
              <span className="text-[10px] uppercase font-bold tracking-widest">Trips Logged</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <span className="text-2xl font-black">$50M+</span>
              <span className="text-[10px] uppercase font-bold tracking-widest">Settled Securely</span>
            </div>
            <div className="flex flex-col items-center gap-2 hidden md:flex">
              <span className="text-2xl font-black">24/7</span>
              <span className="text-[10px] uppercase font-bold tracking-widest">Real-time Sync</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-16 pb-20">
      <Navbar 
        activeTab={activeTab} 
        onTabChange={(tab) => {
          setActiveTab(tab);
          setSelectedTrip(null);
        }} 
      />

      <main className="max-w-7xl mx-auto px-4">
        <AnimatePresence mode="wait">
          {selectedTrip ? (
            <motion.div
              key="trip-detail"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <TripDetail 
                trip={selectedTrip} 
                onBack={() => setSelectedTrip(null)} 
              />
            </motion.div>
          ) : activeTab === 'trips' ? (
            <motion.div
              key="trips-list"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <TripList onSelectTrip={setSelectedTrip} />
            </motion.div>
          ) : (
            <motion.div
              key="blogs-list"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <BlogList />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
