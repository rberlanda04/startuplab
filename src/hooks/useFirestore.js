import { useEffect, useState } from "react";
import { doc, onSnapshot, query } from "firebase/firestore";
import { db } from "../firebase";

// Assina um documento único em tempo real. `path` como ["turmas", turmaId].
export function useDocument(path) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const key = path && path.every(Boolean) ? path.join("/") : null;

  useEffect(() => {
    if (!key) {
      setData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const ref = doc(db, ...path);
    const unsub = onSnapshot(ref, (snap) => {
      setData(snap.exists() ? { id: snap.id, ...snap.data() } : null);
      setLoading(false);
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { data, loading };
}

// Assina uma query em tempo real. `queryFactory` é uma função que retorna a
// Query do Firestore (para poder incluir where/orderBy) ou null para pular.
export function useCollectionQuery(queryFactory, deps = []) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = queryFactory();
    if (!q) {
      setData([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = onSnapshot(query(q), (snap) => {
      setData(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading };
}
