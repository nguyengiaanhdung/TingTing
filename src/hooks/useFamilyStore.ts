import { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { AVATAR_COLORS, DEFAULT_BUDGETS, createSampleTransactions } from '../constants';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import type {
  BudgetCategoryId,
  BudgetLimit,
  FamilyMember,
  FamilyWorkspace,
  TransactionRecord,
} from '../types';
import { generateInviteCode } from '../utils/format';

const LOCAL_TX_KEY = 'tingting_local_transactions_v1';
const LOCAL_BUDGET_KEY = 'tingting_local_budgets_v1';
const LOCAL_FAMILY_KEY = 'tingting_local_family_v1';

const DEFAULT_LOCAL_FAMILY: FamilyWorkspace = {
  id: 'local-family',
  name: 'Gia đình của tôi',
  inviteCode: 'LOCAL1',
  ownerId: 'local-user',
  monthlyBudget: 25000000,
  currency: 'VND',
};

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useFamilyStore() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncState, setSyncState] = useState<'local' | 'connecting' | 'synced' | 'error'>('local');
  const [syncError, setSyncError] = useState<string>('');
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const [family, setFamily] = useState<FamilyWorkspace>(() =>
    readLocal(LOCAL_FAMILY_KEY, DEFAULT_LOCAL_FAMILY),
  );
  const [activeFamilyId, setActiveFamilyId] = useState<string>('');
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>(() =>
    readLocal<TransactionRecord[]>(LOCAL_TX_KEY, []),
  );
  const [budgets, setBudgets] = useState<BudgetLimit[]>(() =>
    readLocal<BudgetLimit[]>(LOCAL_BUDGET_KEY, DEFAULT_BUDGETS),
  );
  const [busyAction, setBusyAction] = useState(false);

  const isCloudMode = Boolean(user && activeFamilyId && activeFamilyId !== 'local-family');

  // Persist local cache whenever not in cloud mode (and also as offline read cache)
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_TX_KEY, JSON.stringify(transactions.slice(0, 200)));
    } catch {
      // ignore quota errors
    }
  }, [transactions]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_BUDGET_KEY, JSON.stringify(budgets));
    } catch {
      // ignore
    }
  }, [budgets]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_FAMILY_KEY, JSON.stringify(family));
    } catch {
      // ignore
    }
  }, [family]);

  // Boot Firestore connectivity check
  useEffect(() => {
    void testFirestoreConnection();
  }, []);

  // Auth listener & user profile bootstrap
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setSyncError('');
      if (!nextUser) {
        setActiveFamilyId('');
        setMembers([]);
        setSyncState('local');
        setFamily(readLocal(LOCAL_FAMILY_KEY, DEFAULT_LOCAL_FAMILY));
        setTransactions(readLocal<TransactionRecord[]>(LOCAL_TX_KEY, []));
        setBudgets(readLocal<BudgetLimit[]>(LOCAL_BUDGET_KEY, DEFAULT_BUDGETS));
        setAuthReady(true);
        return;
      }

      setSyncState('connecting');
      const userRef = doc(db, 'users', nextUser.uid);
      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data();
          const savedFamilyId = typeof data.activeFamilyId === 'string' ? data.activeFamilyId : '';
          if (savedFamilyId) {
            setActiveFamilyId(savedFamilyId);
          } else {
            await createDefaultCloudFamily(nextUser);
          }
        } else {
          // First-time Google user: create profile + default family workspace atomically
          const fid = `fam_${nextUser.uid.slice(0, 16)}_${Date.now().toString(36)}`;
          const inviteCode = generateInviteCode();
          const displayName = (nextUser.displayName || nextUser.email?.split('@')[0] || 'Thành viên').slice(0, 80);
          const familyName = `Gia đình ${displayName}`.slice(0, 80);
          const email = (nextUser.email || '').slice(0, 160);

          const batch = writeBatch(db);
          batch.set(doc(db, 'families', fid), {
            name: familyName,
            inviteCode,
            ownerId: nextUser.uid,
            monthlyBudget: 25000000,
            currency: 'VND',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'families', fid, 'members', nextUser.uid), {
            uid: nextUser.uid,
            displayName,
            role: 'owner',
            avatarColor: AVATAR_COLORS[0],
            inviteCodeUsed: inviteCode,
            joinedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'inviteCodes', inviteCode), {
            familyId: fid,
            familyName,
            createdBy: nextUser.uid,
            createdAt: serverTimestamp(),
          });
          batch.set(userRef, {
            uid: nextUser.uid,
            displayName,
            email,
            activeFamilyId: fid,
            darkMode: document.documentElement.classList.contains('dark'),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
          setActiveFamilyId(fid);
        }
      } catch (err) {
        setSyncState('error');
        setSyncError('Không thể kết nối dữ liệu đám mây lúc này. Dữ liệu cục bộ vẫn được lưu an toàn.');
        console.error('Auth bootstrap error:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  async function createDefaultCloudFamily(currentUser: User) {
    const fid = `fam_${currentUser.uid.slice(0, 16)}_${Date.now().toString(36)}`;
    const inviteCode = generateInviteCode();
    const displayName = (currentUser.displayName || currentUser.email?.split('@')[0] || 'Thành viên').slice(0, 80);
    const familyName = `Gia đình ${displayName}`.slice(0, 80);

    const batch = writeBatch(db);
    batch.set(doc(db, 'families', fid), {
      name: familyName,
      inviteCode,
      ownerId: currentUser.uid,
      monthlyBudget: 25000000,
      currency: 'VND',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'families', fid, 'members', currentUser.uid), {
      uid: currentUser.uid,
      displayName,
      role: 'owner',
      avatarColor: AVATAR_COLORS[0],
      inviteCodeUsed: inviteCode,
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'inviteCodes', inviteCode), {
      familyId: fid,
      familyName,
      createdBy: currentUser.uid,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', currentUser.uid), {
      activeFamilyId: fid,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    setActiveFamilyId(fid);
  }

  // Real-time Firestore listeners for active family
  useEffect(() => {
    if (!authReady || !user || !activeFamilyId) return;

    const familyPath = `families/${activeFamilyId}`;
    const unsubFamily = onSnapshot(
      doc(db, 'families', activeFamilyId),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setFamily({
            id: snap.id,
            name: String(d.name ?? 'Gia đình'),
            inviteCode: String(d.inviteCode ?? ''),
            ownerId: String(d.ownerId ?? ''),
            monthlyBudget: Number(d.monthlyBudget ?? 0),
            currency: 'VND',
          });
          setSyncState('synced');
          setLastSyncedAt(new Date());
        }
      },
      (error) => {
        setSyncState('error');
        setSyncError('Chưa thể đồng bộ thông tin gia đình.');
        handleFirestoreError(error, OperationType.GET, familyPath);
      },
    );

    const membersPath = `families/${activeFamilyId}/members`;
    const unsubMembers = onSnapshot(
      query(collection(db, 'families', activeFamilyId, 'members'), limit(30)),
      (snap) => {
        const list: FamilyMember[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: d.id,
            displayName: String(data.displayName ?? 'Thành viên'),
            role: data.role === 'owner' ? 'owner' : 'member',
            avatarColor: String(data.avatarColor ?? AVATAR_COLORS[0]),
            joinedAtMs: data.joinedAt?.toMillis?.() ?? Date.now(),
          };
        });
        setMembers(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, membersPath),
    );

    const txPath = `families/${activeFamilyId}/transactions`;
    const unsubTx = onSnapshot(
      query(
        collection(db, 'families', activeFamilyId, 'transactions'),
        orderBy('date', 'desc'),
        limit(150),
      ),
      (snap) => {
        const list: TransactionRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            familyId: String(data.familyId ?? activeFamilyId),
            type: data.type === 'income' ? 'income' : 'expense',
            amount: Number(data.amount ?? 0),
            category: data.category,
            title: String(data.title ?? ''),
            note: String(data.note ?? ''),
            date: String(data.date ?? ''),
            memberId: String(data.memberId ?? ''),
            memberName: String(data.memberName ?? 'Thành viên'),
            receiptMerchant: String(data.receiptMerchant ?? ''),
            source: data.source === 'ai_scan' ? 'ai_scan' : 'manual',
            createdAtMs: data.createdAt?.toMillis?.() ?? Date.now(),
          };
        });
        list.sort((a, b) => (b.date === a.date ? b.createdAtMs - a.createdAtMs : b.date.localeCompare(a.date)));
        setTransactions(list);
        setSyncState('synced');
        setLastSyncedAt(new Date());
      },
      (error) => handleFirestoreError(error, OperationType.LIST, txPath),
    );

    const budgetPath = `families/${activeFamilyId}/budgets`;
    const unsubBudgets = onSnapshot(
      query(collection(db, 'families', activeFamilyId, 'budgets'), limit(20)),
      (snap) => {
        const map = new Map<BudgetCategoryId, BudgetLimit>();
        DEFAULT_BUDGETS.forEach((b) => map.set(b.category, b));
        snap.docs.forEach((d) => {
          const data = d.data();
          const cat = data.category as BudgetCategoryId;
          map.set(cat, {
            category: cat,
            limitAmount: Number(data.limitAmount ?? 0),
            alertThreshold: Number(data.alertThreshold ?? 80),
          });
        });
        setBudgets(Array.from(map.values()));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, budgetPath),
    );

    return () => {
      unsubFamily();
      unsubMembers();
      unsubTx();
      unsubBudgets();
    };
  }, [authReady, user, activeFamilyId]);

  const signInGoogle = useCallback(async () => {
    setSyncError('');
    try {
      await signInWithPopup(auth, googleProvider);
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        return { ok: false, message: 'Bạn đã đóng cửa sổ đăng nhập Google.' };
      }
      setSyncError('Không thể đăng nhập Google lúc này. Vui lòng thử lại.');
      return { ok: false, message: 'Không thể đăng nhập Google lúc này.' };
    }
  }, []);

  const signOutGoogle = useCallback(async () => {
    await signOut(auth);
  }, []);

  const addTransaction = useCallback(
    async (payload: Omit<TransactionRecord, 'id' | 'familyId' | 'memberId' | 'memberName' | 'createdAtMs'>) => {
      const cleanTitle = payload.title.trim().slice(0, 120);
      const cleanNote = payload.note.trim().slice(0, 400);
      const cleanMerchant = payload.receiptMerchant.trim().slice(0, 120);
      const safeAmount = Math.max(1, Math.round(Number(payload.amount) || 0));

      if (!isCloudMode || !user) {
        const localTx: TransactionRecord = {
          id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          familyId: family.id,
          type: payload.type,
          amount: safeAmount,
          category: payload.category,
          title: cleanTitle || 'Khoản chi tiêu',
          note: cleanNote,
          date: payload.date,
          memberId: 'local-user',
          memberName: 'Tôi',
          receiptMerchant: cleanMerchant,
          source: payload.source,
          createdAtMs: Date.now(),
        };
        setTransactions((prev) =>
          [localTx, ...prev].sort((a, b) =>
            b.date === a.date ? b.createdAtMs - a.createdAtMs : b.date.localeCompare(a.date),
          ),
        );
        return localTx.id;
      }

      const txId = `tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const memberName = (user.displayName || user.email?.split('@')[0] || 'Thành viên').slice(0, 80);
      const path = `families/${activeFamilyId}/transactions/${txId}`;
      try {
        await setDoc(doc(db, 'families', activeFamilyId, 'transactions', txId), {
          familyId: activeFamilyId,
          type: payload.type,
          amount: safeAmount,
          category: payload.category,
          title: cleanTitle || 'Khoản chi tiêu',
          note: cleanNote,
          date: payload.date,
          memberId: user.uid,
          memberName,
          receiptMerchant: cleanMerchant,
          source: payload.source,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setLastSyncedAt(new Date());
        return txId;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [isCloudMode, user, activeFamilyId, family.id],
  );

  const updateTransaction = useCallback(
    async (
      id: string,
      updates: Pick<TransactionRecord, 'type' | 'amount' | 'category' | 'title' | 'note' | 'date' | 'receiptMerchant' | 'source'>,
    ) => {
      const cleanTitle = updates.title.trim().slice(0, 120);
      const cleanNote = updates.note.trim().slice(0, 400);
      const cleanMerchant = updates.receiptMerchant.trim().slice(0, 120);
      const safeAmount = Math.max(1, Math.round(Number(updates.amount) || 0));

      if (!isCloudMode || !user) {
        setTransactions((prev) =>
          prev
            .map((t) =>
              t.id === id
                ? {
                    ...t,
                    ...updates,
                    title: cleanTitle,
                    note: cleanNote,
                    receiptMerchant: cleanMerchant,
                    amount: safeAmount,
                  }
                : t,
            )
            .sort((a, b) => (b.date === a.date ? b.createdAtMs - a.createdAtMs : b.date.localeCompare(a.date))),
        );
        return;
      }

      const path = `families/${activeFamilyId}/transactions/${id}`;
      try {
        await updateDoc(doc(db, 'families', activeFamilyId, 'transactions', id), {
          type: updates.type,
          amount: safeAmount,
          category: updates.category,
          title: cleanTitle,
          note: cleanNote,
          date: updates.date,
          receiptMerchant: cleanMerchant,
          source: updates.source,
          updatedAt: serverTimestamp(),
        });
        setLastSyncedAt(new Date());
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [isCloudMode, user, activeFamilyId],
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      if (!isCloudMode || !user) {
        setTransactions((prev) => prev.filter((t) => t.id !== id));
        return;
      }
      const path = `families/${activeFamilyId}/transactions/${id}`;
      try {
        await deleteDoc(doc(db, 'families', activeFamilyId, 'transactions', id));
        setLastSyncedAt(new Date());
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [isCloudMode, user, activeFamilyId],
  );

  const updateBudget = useCallback(
    async (category: BudgetCategoryId, limitAmount: number, alertThreshold: number) => {
      const safeLimit = Math.max(0, Math.round(Number(limitAmount) || 0));
      const safeThreshold = Math.min(100, Math.max(10, Math.round(Number(alertThreshold) || 80)));

      if (!isCloudMode || !user) {
        setBudgets((prev) =>
          prev.map((b) =>
            b.category === category
              ? { ...b, limitAmount: safeLimit, alertThreshold: safeThreshold }
              : b,
          ),
        );
        return;
      }

      const path = `families/${activeFamilyId}/budgets/${category}`;
      try {
        await setDoc(doc(db, 'families', activeFamilyId, 'budgets', category), {
          category,
          limitAmount: safeLimit,
          alertThreshold: safeThreshold,
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
        });
        setLastSyncedAt(new Date());
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [isCloudMode, user, activeFamilyId],
  );

  const updateFamilyInfo = useCallback(
    async (name: string, monthlyBudget: number) => {
      const safeName = name.trim().slice(0, 80) || 'Gia đình của tôi';
      const safeBudget = Math.max(0, Math.round(Number(monthlyBudget) || 0));

      if (!isCloudMode || !user) {
        setFamily((prev) => ({ ...prev, name: safeName, monthlyBudget: safeBudget }));
        return;
      }

      const path = `families/${activeFamilyId}`;
      try {
        await updateDoc(doc(db, 'families', activeFamilyId), {
          name: safeName,
          monthlyBudget: safeBudget,
          updatedAt: serverTimestamp(),
        });
        setLastSyncedAt(new Date());
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [isCloudMode, user, activeFamilyId],
  );

  const joinFamilyByCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
      if (!user) return { ok: false, message: 'Vui lòng đăng nhập Google trước khi tham gia gia đình.' };
      const code = rawCode.trim().toUpperCase();
      if (!/^[A-Z0-9]{6}$/.test(code)) {
        return { ok: false, message: 'Mã mời gồm đúng 6 ký tự chữ in hoa hoặc số.' };
      }

      setBusyAction(true);
      try {
        const inviteSnap = await getDoc(doc(db, 'inviteCodes', code));
        if (!inviteSnap.exists()) {
          return { ok: false, message: 'Không tìm thấy gia đình với mã mời này.' };
        }
        const { familyId, familyName } = inviteSnap.data() as { familyId: string; familyName: string };
        const displayName = (user.displayName || user.email?.split('@')[0] || 'Thành viên').slice(0, 80);
        const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

        const batch = writeBatch(db);
        batch.set(doc(db, 'families', familyId, 'members', user.uid), {
          uid: user.uid,
          displayName,
          role: 'member',
          avatarColor: color,
          inviteCodeUsed: code,
          joinedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', user.uid), {
          activeFamilyId: familyId,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();

        setActiveFamilyId(familyId);
        return { ok: true, message: `Đã tham gia ${familyName} thành công.` };
      } catch (err) {
        console.error('Join family error:', err);
        return { ok: false, message: 'Không thể tham gia gia đình lúc này. Vui lòng kiểm tra mã mời.' };
      } finally {
        setBusyAction(false);
      }
    },
    [user],
  );

  const seedSampleRecords = useCallback(async () => {
    const samples = createSampleTransactions(
      isCloudMode ? activeFamilyId : family.id,
      user?.uid || 'local-user',
      user?.displayName || 'Tôi',
    );
    for (const s of samples) {
      await addTransaction({
        type: s.type,
        amount: s.amount,
        category: s.category,
        title: s.title,
        note: s.note,
        date: s.date,
        receiptMerchant: s.receiptMerchant,
        source: s.source,
      });
    }
  }, [isCloudMode, activeFamilyId, family.id, user, addTransaction]);

  const importBackupJSON = useCallback(
    async (fileText: string): Promise<{ ok: boolean; message: string }> => {
      try {
        const parsed = JSON.parse(fileText) as {
          family?: Partial<FamilyWorkspace>;
          budgets?: BudgetLimit[];
          transactions?: TransactionRecord[];
        };
        if (!Array.isArray(parsed.transactions)) {
          return { ok: false, message: 'File sao lưu không đúng định dạng của Ting Ting.' };
        }
        const imported = parsed.transactions.slice(0, 100);
        for (const tx of imported) {
          if (!tx.amount || tx.amount <= 0) continue;
          await addTransaction({
            type: tx.type === 'income' ? 'income' : 'expense',
            amount: Number(tx.amount),
            category: tx.category || 'other',
            title: String(tx.title || 'Giao dịch khôi phục').slice(0, 120),
            note: String(tx.note || '').slice(0, 400),
            date: /^\d{4}-\d{2}-\d{2}$/.test(String(tx.date)) ? String(tx.date) : new Date().toISOString().slice(0, 10),
            receiptMerchant: String(tx.receiptMerchant || '').slice(0, 120),
            source: tx.source === 'ai_scan' ? 'ai_scan' : 'manual',
          });
        }
        if (Array.isArray(parsed.budgets)) {
          for (const b of parsed.budgets) {
            await updateBudget(b.category, b.limitAmount, b.alertThreshold);
          }
        }
        return { ok: true, message: `Đã khôi phục ${imported.length} giao dịch thành công.` };
      } catch {
        return { ok: false, message: 'Không đọc được file sao lưu JSON.' };
      }
    },
    [addTransaction, updateBudget],
  );

  return {
    user,
    authReady,
    isCloudMode,
    syncState,
    syncError,
    lastSyncedAt,
    busyAction,
    family,
    members: isCloudMode
      ? members
      : [
          {
            uid: 'local-user',
            displayName: 'Tôi (Thiết bị này)',
            role: 'owner' as const,
            avatarColor: AVATAR_COLORS[0],
            joinedAtMs: Date.now(),
          },
        ],
    transactions,
    budgets,
    signInGoogle,
    signOutGoogle,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    updateBudget,
    updateFamilyInfo,
    joinFamilyByCode,
    seedSampleRecords,
    importBackupJSON,
  };
}
