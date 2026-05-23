export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  createdAt: any;
}

export interface Trip {
  id: string;
  name: string;
  description?: string;
  ownerId: string;
  members: string[]; // UIDs or Manual Names
  manualMembers?: string[]; // List of names for non-account members
  currency: string;
  createdAt: any;
  updatedAt?: any;
}

export interface Expense {
  id: string;
  tripId: string;
  description: string;
  amount: number;
  paidBy: string; // UID
  splitBetween: string[]; // UIDs
  notes?: string;
  timestamp: any;
  createdBy: string;
}

export interface Blog {
  id: string;
  title: string;
  content: string;
  authorId: string;
  authorName: string;
  status: 'draft' | 'public';
  createdAt: any;
  tripId?: string;
}

export interface Settlement {
  from: string;
  to: string;
  amount: number;
}
