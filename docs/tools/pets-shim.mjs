// Records what duck.js builds: every div with its position, size, colour and children.
export function div() {
  const node = { p: {}, kids: [] };
  const api = new Proxy({}, {
    get(_, k) {
      if (k === "__node") return node;
      if (k === "child") return (c) => { if (c) node.kids.push(c); return api; };
      if (k === "children") return (cs) => { for (const c of cs ?? []) if (c) node.kids.push(c); return api; };
      if (k === "when") return (cond, fn) => (cond ? fn(api) : api);
      return (...a) => { node.p[k] = a.length ? a[0] : true; return api; };
    },
  });
  return api;
}
