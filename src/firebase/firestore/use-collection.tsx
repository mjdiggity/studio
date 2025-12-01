'use client';
import {
  getFirestore,
  onSnapshot,
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  DocumentReference,
  Query,
  FirestoreError,
} from 'firebase/firestore';
import { useEffect, useState, useMemo } from 'react';
import { useFirebase, useUser } from '@/firebase/provider';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

type QueryConstraint =
  | ReturnType<typeof where>
  // Note: Add other constraint types like orderBy, limit, etc. as needed

type CollectionHookResult<T> = {
  data: T[] | null;
  isLoading: boolean;
  error: FirestoreError | null;
};

// Internal type, not exported
type InternalQuery = {
  _query: {
    path: {
      canonicalString: () => string;
    };
  };
};

export function useCollection<T>(
  targetRefOrQuery: DocumentReference | Query | null
): CollectionHookResult<T> {
  const [data, setData] = useState<T[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<FirestoreError | null>(null);
  const { user } = useUser();

  const memoizedTargetRefOrQuery = useMemo(
    () => targetRefOrQuery,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [targetRefOrQuery]
  );

  useEffect(() => {
    if (!memoizedTargetRefOrQuery) {
      setIsLoading(false);
      setData(null);
      return;
    }

    setIsLoading(true);

    const isQuery = 'onSnapshot' in memoizedTargetRefOrQuery && '_query' in memoizedTargetRefOrQuery;
    const query = isQuery ? (memoizedTargetRefOrQuery as Query) : collection(getFirestore(), memoizedTargetRefOrQuery.path);

    const unsubscribe = onSnapshot(
      query,
      (snapshot) => {
        const results: T[] = [];
        snapshot.forEach((doc) => {
          results.push({ ...(doc.data() as T), id: doc.id });
        });
        setData(results);
        setIsLoading(false);
        setError(null);
      },
      (err: FirestoreError) => {
        console.error('useCollection snapshot error:', err);
        setError(err);
        setIsLoading(false);
        
        let path = "unknown path";
        if ('path' in memoizedTargetRefOrQuery) {
          path = memoizedTargetRefOrQuery.path;
        } else if ('_query' in memoizedTargetRefOrQuery) {
          path = (memoizedTargetRefOrQuery as unknown as InternalQuery)._query.path.canonicalString();
        }

        const contextualError = new FirestorePermissionError({
          operation: 'list',
          path,
        })
        errorEmitter.emit('permission-error', contextualError)
      }
    );

    return () => unsubscribe();
  }, [memoizedTargetRefOrQuery, user]);

  const memoizedData = useMemo(() => data, [data]);

  return { data: memoizedData, isLoading, error };
}
