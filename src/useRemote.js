import { useEffect, useRef, useState } from "react";
import { errorMessage } from "./api";

export function useRemote(loader, dependencies = [], delay = 0) {
  const loaderRef = useRef(loader),
    controllerRef = useRef(null);
  loaderRef.current = loader;
  const [data, setData] = useState(null),
    [busy, setBusy] = useState(true),
    [error, setError] = useState("");
  const reload = async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setBusy(true);
    setError("");
    try {
      const result = await loaderRef.current(controller.signal);
      if (!controller.signal.aborted) setData(result);
      return result;
    } catch (error) {
      if (!controller.signal.aborted) setError(errorMessage(error));
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  };
  useEffect(() => {
    const timeout = setTimeout(reload, delay);
    return () => {
      clearTimeout(timeout);
      controllerRef.current?.abort();
    };
  }, dependencies);
  return { data, setData, busy, error, setError, reload };
}
