import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "./api";

// Small GET hook: returns { data, error, loading, reload }.
export function useFetch(url, params) {
  const [state, setState] = useState({ data: null, error: "", loading: true });
  const key = JSON.stringify(params ?? {});

  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    api.get(url, { params: JSON.parse(key) })
      .then((res) => setState({ data: res.data, error: "", loading: false }))
      .catch((err) => setState({ data: null, error: errorMessage(err), loading: false }));
  }, [url, key]);

  useEffect(load, [load]);
  return { ...state, reload: load };
}
