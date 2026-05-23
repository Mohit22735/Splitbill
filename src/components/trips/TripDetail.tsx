import { useEffect, useState } from 'react';
import { collection, query, onSnapshot, orderBy, addDoc, serverTimestamp, doc, updateDoc, arrayUnion, getDocs, where, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';
import { Trip, Expense, UserProfile } from '../../types';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Plus, DollarSign, Receipt, Users, Clock, Info, CheckCircle2, UserPlus, Trash2 } from 'lucide-react';
import { cn, formatCurrency } from '../../lib/utils';
import { format } from 'date-fns';
import { calculateSettlements, getMemberBalance } from '../../lib/settlements';

export function TripDetail({ trip, onBack }: { trip: Trip, onBack: () => void }) {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [members, setMembers] = useState<Record<string, UserProfile>>({});
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // New Expense state
  const [newDesc, setNewDesc] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newPaidBy, setNewPaidBy] = useState(user?.uid || '');
  const [newSplitBetween, setNewSplitBetween] = useState<string[]>([...(trip.members || []), ...(trip.manualMembers || [])]);
  const [newNotes, setNewNotes] = useState('');

  // Add Member state
  const [memberTab, setMemberTab] = useState<'invite' | 'manual'>('invite');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [manualMemberName, setManualMemberName] = useState('');

  useEffect(() => {
    // Fetch members profile data
    const fetchMembers = async () => {
      const memberData: Record<string, UserProfile> = {};
      try {
        for (const uid of trip.members) {
          const userRef = doc(db, 'users', uid);
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            memberData[uid] = userSnap.data() as UserProfile;
          } else {
            memberData[uid] = { uid, displayName: 'Unknown', email: '', createdAt: null };
          }
        }
        // Handle manual members mapping for display
        if (trip.manualMembers) {
          trip.manualMembers.forEach(name => {
            memberData[name] = { uid: name, displayName: name, email: 'Manual Member', createdAt: null };
          });
        }
        setMembers(memberData);
      } catch (err) {
        console.error("Error fetching members:", err);
      }
    };

    fetchMembers();

    // Listen for expenses
    const q = query(
      collection(db, 'trips', trip.id, 'expenses'),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Expense));
      setExpenses(list);
      setLoading(false);
    });

    return unsubscribe;
  }, [trip.id, trip.members]);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newDesc.trim() || !newAmount) return;

    try {
      await addDoc(collection(db, 'trips', trip.id, 'expenses'), {
        tripId: trip.id,
        description: newDesc,
        amount: parseFloat(newAmount),
        paidBy: newPaidBy,
        splitBetween: newSplitBetween,
        notes: newNotes,
        timestamp: serverTimestamp(),
        createdBy: user.uid,
      });

      // Update trip updated_at
      await updateDoc(doc(db, 'trips', trip.id), {
        updatedAt: serverTimestamp()
      });

      setIsExpenseModalOpen(false);
      setNewDesc('');
      setNewAmount('');
      setNewNotes('');
    } catch (error) {
      console.error('Error adding expense:', error);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (memberTab === 'invite') {
      if (!newMemberEmail.trim()) return;
      try {
        const q = query(collection(db, 'users'), where('email', '==', newMemberEmail.trim()));
        const snap = await getDocs(q);

        if (snap.empty) {
          alert('User not found. They must sign in to SplitTrip first.');
          return;
        }

        const newUser = snap.docs[0].data() as UserProfile;
        if (trip.members.includes(newUser.uid)) {
          alert('User is already a member.');
          return;
        }

        await updateDoc(doc(db, 'trips', trip.id), {
          members: arrayUnion(newUser.uid),
          updatedAt: serverTimestamp()
        });

        setIsMemberModalOpen(false);
        setNewMemberEmail('');
      } catch (error) {
        console.error('Error adding member:', error);
      }
    } else {
      if (!manualMemberName.trim()) return;
      try {
        await updateDoc(doc(db, 'trips', trip.id), {
          manualMembers: arrayUnion(manualMemberName.trim()),
          updatedAt: serverTimestamp()
        });
        setIsMemberModalOpen(false);
        setManualMemberName('');
      } catch (error) {
        console.error('Error adding manual member:', error);
      }
    }
  };

  const allTripMembers = [...(trip.members || []), ...(trip.manualMembers || [])];
  const settlements = calculateSettlements(expenses, allTripMembers);
  const userBalance = getMemberBalance(expenses, user?.uid || '');

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors mb-6 group"
      >
        <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
        <span className="font-medium">All Trips</span>
      </button>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
              {trip.members.length} members
            </span>
          </div>
          <h1 className="text-4xl font-black text-gray-900 tracking-tighter mb-2">{trip.name}</h1>
          <p className="text-gray-500 text-lg leading-relaxed">{trip.description}</p>
        </div>
        
        <div className="flex flex-col items-end gap-3">
          <div className={cn(
            "px-6 py-4 rounded-3xl flex flex-col items-end",
            userBalance >= 0 ? "bg-green-50" : "bg-red-50"
          )}>
            <span className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-1">
              Your Net Balance
            </span>
            <span className={cn(
              "text-2xl font-black tabular-nums",
              userBalance >= 0 ? "text-green-600" : "text-red-600"
            )}>
              {userBalance >= 0 ? '+' : ''}{formatCurrency(userBalance, trip.currency)}
            </span>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setIsMemberModalOpen(true)}
              className="p-3 bg-white border border-gray-200 rounded-2xl hover:bg-gray-50 transition-all active:scale-95 text-gray-600"
              title="Add Member"
            >
              <UserPlus className="w-6 h-6" />
            </button>
            <button 
              onClick={() => setIsExpenseModalOpen(true)}
              className="bg-blue-600 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-blue-700 transition-all active:scale-95 shadow-lg shadow-blue-500/20"
            >
              <Plus className="w-5 h-5" />
              <span>Log Expense</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Left Column: Expenses */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between pb-2 border-b border-gray-100">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Receipt className="w-5 h-5 text-blue-600" />
              Activity Feed
            </h2>
          </div>

          {loading ? (
            <div className="animate-pulse space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-24 bg-gray-100 rounded-3xl" />
              ))}
            </div>
          ) : expenses.length === 0 ? (
            <div className="py-12 text-center bg-gray-50 rounded-3xl border border-dashed border-gray-200">
              <Receipt className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">No expenses logged yet</p>
              <button 
                onClick={() => setIsExpenseModalOpen(true)}
                className="mt-2 text-blue-600 text-sm font-bold hover:underline"
              >
                Add the first expense
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {expenses.map((expense, index) => (
                <motion.div
                  key={expense.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md hover:border-blue-100 transition-all group"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex gap-4">
                      <div className="bg-gray-50 p-3 rounded-2xl group-hover:bg-blue-50 transition-colors">
                        <DollarSign className="w-6 h-6 text-gray-400 group-hover:text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900 group-hover:text-blue-600 transition-colors">{expense.description}</h4>
                        <p className="text-sm text-gray-500 mt-0.5">
                          Paid by <span className="font-semibold">{members[expense.paidBy]?.displayName || '...'}</span>
                        </p>
                        {expense.notes && (
                          <div className="mt-2 flex items-start gap-1.5 text-xs text-gray-400 italic bg-gray-50 px-2 py-1 rounded-lg">
                            <Info className="w-3 h-3 mt-0.5" />
                            <span>{expense.notes}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-black text-gray-900 tabular-nums">
                        {formatCurrency(expense.amount, trip.currency)}
                      </p>
                      <p className="text-[10px] uppercase font-bold tracking-widest text-gray-400 mt-1">
                        {expense.timestamp?.toDate ? format(expense.timestamp.toDate(), 'HH:mm • MMM d') : 'Processing'}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-gray-50 flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <Users className="w-3 h-3 text-gray-400" />
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">
                        SPLIT {expense.splitBetween.length} WAYS
                      </span>
                    </div>
                    <div className="flex -space-x-1.5">
                      {expense.splitBetween.map((uid) => (
                        <div key={uid} title={members[uid]?.displayName} className="w-5 h-5 rounded-full border border-white bg-gray-200" />
                      ))}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Settlements & Members */}
        <div className="space-y-10">
          {/* Settlements Section */}
          <section className="bg-gray-900 text-white rounded-[2rem] p-8 shadow-2xl">
            <h3 className="text-lg font-black uppercase tracking-widest text-blue-400 mb-6 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5" />
              Settlements
            </h3>
            {settlements.length === 0 ? (
              <p className="text-gray-400 text-sm italic">Everyone is even! Time for another drink? 🍻</p>
            ) : (
              <div className="space-y-6">
                {settlements.map((s, i) => (
                  <div key={i} className="flex items-center gap-4 group">
                    <div className="flex-1">
                      <p className="text-sm font-bold text-gray-300">
                        <span className="text-white">{members[s.from]?.displayName || 'Someone'}</span>
                        <span className="mx-2 text-gray-600">owes</span>
                        <span className="text-white">{members[s.to]?.displayName || 'Someone'}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-black text-blue-400 tabular-nums">{formatCurrency(s.amount, trip.currency)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Members Section */}
          <section className="bg-white rounded-[2rem] p-8 border border-gray-100">
            <h3 className="text-lg font-black text-gray-900 mb-6 flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-600" />
              Trip Members
            </h3>
            <div className="space-y-4">
              {allTripMembers.map(uid => (
                <div key={uid} className="flex items-center justify-between group">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-gray-100 flex items-center justify-center font-bold text-gray-400 text-xs">
                      {members[uid]?.displayName[0] || '?'}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900">{members[uid]?.displayName}</p>
                      <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">
                        {uid === trip.ownerId ? 'Trip Leader' : trip.manualMembers?.includes(uid) ? 'Manual Entry' : 'Adventurer'}
                      </p>
                    </div>
                  </div>
                  {uid !== user?.uid && (
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-full uppercase">Active</span>
                    </div>
                  )}
                </div>
              ))}
              <button 
                onClick={() => setIsMemberModalOpen(true)}
                className="w-full mt-4 flex items-center justify-center gap-2 py-3 border-2 border-dashed border-gray-100 rounded-2xl text-gray-400 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50 transition-all text-sm font-bold"
              >
                <UserPlus className="w-4 h-4" />
                Invite Someone
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* New Expense Modal */}
      <AnimatePresence>
        {isExpenseModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsExpenseModalOpen(false)}
              className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white rounded-[2.5rem] p-10 w-full max-w-2xl shadow-2xl overflow-y-auto max-h-[90vh]"
            >
              <button 
                onClick={() => setIsExpenseModalOpen(false)}
                className="absolute top-8 right-8 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-7 h-7" />
              </button>

              <h2 className="text-3xl font-black text-gray-900 mb-2">New Expense</h2>
              <p className="text-gray-500 mb-10 text-lg">Who paid and how should it be split?</p>

              <form onSubmit={handleAddExpense} className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-black uppercase tracking-widest text-gray-400 mb-3">Amount Paid</label>
                    <div className="relative">
                      <span className="absolute left-5 top-1/2 -translate-y-1/2 text-2xl font-black text-gray-400">
                        {formatCurrency(0, trip.currency).replace(/[0., ]/g, '')}
                      </span>
                      <input 
                        type="number" 
                        step="0.01"
                        required
                        value={newAmount}
                        onChange={(e) => setNewAmount(e.target.value)}
                        placeholder="0.00"
                        className="w-full bg-gray-50 border-none rounded-3xl pl-12 pr-6 py-5 text-2xl font-black text-gray-900 focus:ring-2 focus:ring-blue-500 transition-all outline-none tabular-nums"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-black uppercase tracking-widest text-gray-400 mb-3">Description</label>
                    <input 
                      type="text" 
                      required
                      value={newDesc}
                      onChange={(e) => setNewDesc(e.target.value)}
                      placeholder="e.g. Dinner at the Marina"
                      className="w-full bg-gray-50 border-none rounded-3xl px-6 py-5 text-xl font-bold text-gray-900 focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <label className="block text-sm font-black uppercase tracking-widest text-gray-400 mb-4">Paid By</label>
                    <div className="space-y-2">
                       {allTripMembers.map(uid => (
                         <button
                           key={uid}
                           type="button"
                           onClick={() => setNewPaidBy(uid)}
                           className={cn(
                             "w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all",
                             newPaidBy === uid 
                               ? "border-blue-600 bg-blue-50/50 shadow-sm" 
                               : "border-gray-100 hover:border-gray-200 bg-white"
                           )}
                         >
                           <div className="flex items-center gap-3">
                             <div className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-[10px] font-bold text-gray-400">
                               {members[uid]?.displayName[0]}
                             </div>
                             <span className={cn("text-sm font-bold", newPaidBy === uid ? "text-blue-600" : "text-gray-700")}>
                               {uid === user?.uid ? 'Me' : members[uid]?.displayName}
                             </span>
                           </div>
                           {newPaidBy === uid && <CheckCircle2 className="w-5 h-5 text-blue-600" />}
                         </button>
                       ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-black uppercase tracking-widest text-gray-400 mb-4">Split Between ({newSplitBetween.length})</label>
                    <div className="space-y-2">
                      <button 
                        type="button"
                        onClick={() => setNewSplitBetween(newSplitBetween.length === allTripMembers.length ? [] : allTripMembers)}
                        className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-2 px-1 hover:underline"
                      >
                       {newSplitBetween.length === allTripMembers.length ? 'DESELECT ALL' : 'SELECT ALL'}
                      </button>
                      {allTripMembers.map(uid => (
                        <button
                          key={uid}
                          type="button"
                          onClick={() => {
                            if (newSplitBetween.includes(uid)) {
                              setNewSplitBetween(newSplitBetween.filter(id => id !== uid));
                            } else {
                              setNewSplitBetween([...newSplitBetween, uid]);
                            }
                          }}
                          className={cn(
                            "w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all",
                            newSplitBetween.includes(uid) 
                              ? "border-blue-600 bg-blue-50/50 shadow-sm" 
                              : "border-gray-100 hover:border-gray-200 bg-white opacity-60"
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-[10px] font-bold text-gray-400">
                              {members[uid]?.displayName[0]}
                            </div>
                            <span className={cn("text-sm font-bold", newSplitBetween.includes(uid) ? "text-blue-600" : "text-gray-700")}>
                              {uid === user?.uid ? 'Me' : members[uid]?.displayName}
                            </span>
                          </div>
                          <div className={cn(
                            "w-5 h-5 rounded-lg border-2 flex items-center justify-center transition-all",
                            newSplitBetween.includes(uid) ? "bg-blue-600 border-blue-600" : "border-gray-200"
                          )}>
                             {newSplitBetween.includes(uid) && <span className="text-[10px] text-white">✓</span>}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                   <label className="block text-sm font-black uppercase tracking-widest text-gray-400 mb-3">Notes & Observations</label>
                   <textarea 
                    rows={3}
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    placeholder="Any specific details about this expense?"
                    className="w-full bg-gray-50 border-none rounded-3xl px-6 py-5 text-gray-900 focus:ring-2 focus:ring-blue-500 transition-all outline-none resize-none"
                  />
                </div>

                <div className="flex gap-4 pt-6">
                  <button 
                    type="button"
                    onClick={() => setIsExpenseModalOpen(false)}
                    className="flex-1 px-8 py-5 rounded-3xl font-black text-gray-500 hover:bg-gray-100 transition-colors uppercase tracking-widest text-sm"
                  >
                    Discard
                  </button>
                  <button 
                    type="submit"
                    disabled={!newAmount || parseFloat(newAmount) <= 0 || newSplitBetween.length === 0}
                    className="flex-[2] bg-blue-600 text-white px-8 py-5 rounded-3xl font-black hover:bg-blue-700 transition-all active:scale-95 shadow-xl shadow-blue-500/20 disabled:opacity-50 disabled:pointer-events-none uppercase tracking-widest"
                  >
                    Confirm Expense
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Member Invite Modal */}
      <AnimatePresence>
        {isMemberModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
             <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMemberModalOpen(false)}
              className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white rounded-3xl p-10 w-full max-w-lg shadow-2xl"
            >
              <h2 className="text-2xl font-black text-gray-900 mb-2">Manage Members</h2>
              <p className="text-gray-500 mb-6">Who's joining the adventure?</p>

              <div className="flex p-1 bg-gray-100 rounded-2xl mb-8">
                <button 
                  onClick={() => setMemberTab('invite')}
                  className={cn(
                    "flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
                    memberTab === 'invite' ? "bg-white text-blue-600 shadow-sm" : "text-gray-500"
                  )}
                >
                  Invite Email
                </button>
                <button 
                  onClick={() => setMemberTab('manual')}
                  className={cn(
                    "flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
                    memberTab === 'manual' ? "bg-white text-blue-600 shadow-sm" : "text-gray-500"
                  )}
                >
                  Add Manually
                </button>
              </div>

              <form onSubmit={handleAddMember} className="space-y-6">
                {memberTab === 'invite' ? (
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">User Email</label>
                    <input 
                      type="email" 
                      required
                      value={newMemberEmail}
                      onChange={(e) => setNewMemberEmail(e.target.value)}
                      placeholder="adventure@example.com"
                      className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 text-gray-900 focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Member Name</label>
                    <input 
                      type="text" 
                      required
                      value={manualMemberName}
                      onChange={(e) => setManualMemberName(e.target.value)}
                      placeholder="e.g. John Doe"
                      className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 text-gray-900 focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                    />
                  </div>
                )}
                <div className="flex gap-3">
                   <button 
                    type="button"
                    onClick={() => setIsMemberModalOpen(false)}
                    className="flex-1 px-6 py-4 rounded-2xl font-bold text-gray-500 hover:bg-gray-100 transition-colors uppercase tracking-widest text-xs"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] bg-gray-900 text-white px-6 py-4 rounded-2xl font-bold hover:bg-gray-800 transition-all active:scale-95 uppercase tracking-widest text-xs shadow-lg shadow-gray-900/20"
                  >
                    Send Invitation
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

function X({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
  );
}
