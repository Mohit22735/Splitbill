import { Compass, LogOut, User as UserIcon, BookOpen } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../lib/utils';

export function Navbar({ onTabChange, activeTab }: { onTabChange: (tab: string) => void, activeTab: string }) {
  const { user, profile, signIn, signOut } = useAuth();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <div 
          className="flex items-center gap-2 cursor-pointer" 
          onClick={() => onTabChange('trips')}
        >
          <div className="bg-blue-600 p-2 rounded-xl">
            <Compass className="w-6 h-6 text-white" />
          </div>
          <span className="font-bold text-xl tracking-tight text-gray-900">SplitTrip</span>
        </div>

        <div className="hidden md:flex items-center gap-8">
          <button 
            onClick={() => onTabChange('trips')}
            className={cn(
              "text-sm font-medium transition-colors",
              activeTab === 'trips' ? "text-blue-600" : "text-gray-500 hover:text-gray-900"
            )}
          >
            My Trips
          </button>
          <button 
            onClick={() => onTabChange('blogs')}
            className={cn(
              "text-sm font-medium transition-colors",
              activeTab === 'blogs' ? "text-blue-600" : "text-gray-500 hover:text-gray-900"
            )}
          >
            Travel Logs
          </button>
        </div>

        <div className="flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-gray-900">{profile?.displayName}</p>
                <p className="text-xs text-gray-500">{user.email}</p>
              </div>
              {user.photoURL ? (
                <img src={user.photoURL} alt="Avatar" className="w-8 h-8 rounded-full border border-gray-200" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center border border-gray-200">
                  <UserIcon className="w-4 h-4 text-gray-500" />
                </div>
              )}
              <button 
                onClick={() => signOut()}
                className="p-2 text-gray-500 hover:text-red-600 transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <button 
              onClick={() => signIn()}
              className="bg-gray-900 text-white px-5 py-2 rounded-full text-sm font-medium hover:bg-gray-800 transition-all active:scale-95"
            >
              Get Started
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
