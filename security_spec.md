# SplitTrip Security Specification

## Data Invariants
1. A user can only read/write their own profile in `/users/{userId}`.
2. A trip can only be read/updated by its members.
3. Only members of a trip can create/read/update/delete expenses within that trip.
4. An expense must belong to a trip that exists and where the user is a member.
5. Expenses must have a positive amount.
6. The `paidBy` and `splitBetween` fields in an expense must contain UIDs that are members of the parent trip.
7. Blogs are readable by everyone, but only the author can update/delete them.

## The Dirty Dozen Payloads (Rejection Targets)
1. **P1: Cross-User Profile Write**: Authenticated User A trying to update `/users/UserB`.
2. **P2: Trip Hijack**: User A (non-member) trying to read `/trips/TripB`.
3. **P3: Member Injection**: User A (non-member) trying to add themselves to `/trips/TripB.members`.
4. **P4: Rogue Expense**: User A (non-member of Trip B) trying to add an expense to `/trips/TripB/expenses/newExpense`.
5. **P5: Negative Bill**: User B (member) trying to create an expense with amount -100.
6. **P6: Settlement Forgery**: User B (member) trying to set `paidBy` to User C in an expense User B created.
7. **P7: Unauthorized Settlement Access**: User A (non-member) trying to list expenses for Trip B.
8. **P8: Content Erasure**: User A trying to delete a blog post authored by User B.
9. **P9: Identity Spoofing**: User A creating a trip and setting `ownerId` to User B.
10. **P10: Orphaned Expense**: Creating an expense for a non-existent trip ID.
11. **P11: History Alteration**: User B trying to change the `createdAt` timestamp of an old expense.
12. **P12: Member Access Poisoning**: User B trying to invite a non-existent user ID or a malformed ID string.

## Test Runner (firestore.rules.test.ts)
(To be implemented if environment supports vitest/jest for firestore rules tests. For now, I will focus on the rules themselves and ensure they block these scenarios.)
