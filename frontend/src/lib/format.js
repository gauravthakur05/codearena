export const label = (value) =>
  value.toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export const formatDate = (value) =>
  new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export const formatMemory = (kb) => (kb ? `${(kb / 1024).toFixed(1)} MB` : "–");
