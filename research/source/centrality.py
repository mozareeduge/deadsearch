#!/usr/bin/env python3
"""Entity centrality for the Beheshte Zahra ERD, per entity-centrality-guide-fa-en.md.

Pure stdlib (no networkx needed). Two graphs are scored:
  conceptual  ERD.md section 1 (mermaid erDiagram)
  planned     ERD.md section 5 (normalized/planned schema)

Edge direction: referencing -> referenced (FK direction), e.g. BURIAL -> GRAVE.
Undirected metrics use the simple undirected projection of the same edges.
Parallel edges collapsed per direction, then per unordered pair; no self-loops exist here.
PageRank: alpha=0.85, dangling nodes redistribute uniformly (NetworkX default semantics).
Betweenness: Brandes on U, normalized 2/((N-1)(N-2)) for undirected graphs.
Composite (guide section 5):
  100 * (0.30*DegreeCent + 0.25*InDegreeCent + 0.25*Betweenness + 0.20*PageRank/max(PageRank))
"""
import csv, json, math, sys
from collections import deque

sys.stdout.reconfigure(encoding="utf-8")

MODELS = {
    "conceptual": {
        "entities": ["CEMETERY_ORG", "SECTION", "ROW_IN_SECTION", "GRAVE", "BURIAL",
                     "DECEASED", "ROUTE_TARGET", "VISITOR", "SEARCH_QUERY", "MATCH"],
        # (referencing, referenced)
        "edges": [("SECTION", "CEMETERY_ORG"), ("ROW_IN_SECTION", "SECTION"),
                  ("GRAVE", "ROW_IN_SECTION"), ("BURIAL", "GRAVE"), ("BURIAL", "DECEASED"),
                  ("ROUTE_TARGET", "SECTION"), ("SEARCH_QUERY", "VISITOR"),
                  ("MATCH", "SEARCH_QUERY"), ("MATCH", "BURIAL")],
    },
    "planned": {
        "entities": ["CEMETERY", "SECTION", "ROWS", "GRAVE", "DECEASED",
                     "BURIAL", "SEARCH_LOG", "SEARCH_MATCH"],
        "edges": [("SECTION", "CEMETERY"), ("ROWS", "SECTION"), ("GRAVE", "ROWS"),
                  ("BURIAL", "GRAVE"), ("BURIAL", "DECEASED"),
                  ("SEARCH_MATCH", "SEARCH_LOG"), ("SEARCH_MATCH", "BURIAL")],
    },
}

def build(entities, edges):
    N = len(entities)
    dedup = sorted(set(edges))
    out = {v: set() for v in entities}; inn = {v: set() for v in entities}
    und = {v: set() for v in entities}
    for a, b in dedup:
        assert a != b, "self-loop must be reported separately"
        out[a].add(b); inn[b].add(a); und[a].add(b); und[b].add(a)
    return N, dedup, out, inn, und

def betweenness_undirected(entities, und):
    # Brandes algorithm, endpoints excluded, normalized for undirected graphs.
    N = len(entities)
    bet = {v: 0.0 for v in entities}
    for s in entities:
        stack, pred = [], {v: [] for v in entities}
        sigma = dict.fromkeys(entities, 0.0); sigma[s] = 1.0
        dist = dict.fromkeys(entities, -1); dist[s] = 0
        q = deque([s])
        while q:
            v = q.popleft(); stack.append(v)
            for w in und[v]:
                if dist[w] < 0:
                    q.append(w); dist[w] = dist[v] + 1
                if dist[w] == dist[v] + 1:
                    sigma[w] += sigma[v]; pred[w].append(v)
        delta = dict.fromkeys(entities, 0.0)
        while stack:
            w = stack.pop()
            for v in pred[w]:
                if sigma[w]:
                    delta[v] += (sigma[v] / sigma[w]) * (1.0 + delta[w])
            if w != s:
                bet[w] += delta[w]
    for v in bet:
        bet[v] /= 2.0  # each unordered pair counted twice
    if N > 2:
        scale = 2.0 / ((N - 1) * (N - 2))
        for v in bet:
            bet[v] *= scale
    return bet

def harmonic(entities, und):
    out = {}
    for s in entities:
        dist = {s: 0}; q = deque([s])
        while q:
            v = q.popleft()
            for w in und[v]:
                if w not in dist:
                    dist[w] = dist[v] + 1; q.append(w)
        out[s] = sum(1.0 / d for v, d in dist.items() if d > 0)  # unreachable contribute 0
    return out

def pagerank(entities, out, alpha=0.85, tol=1e-10, max_iter=1000):
    N = len(entities)
    if N == 0: return {}
    pr = {v: 1.0 / N for v in entities}
    dangling = [v for v in entities if not out[v]]
    for _ in range(max_iter):
        dangling_mass = alpha * sum(pr[d] for d in dangling) / N
        new = {v: (1 - alpha) / N + dangling_mass for v in entities}
        for u in entities:
            if out[u]:
                share = alpha * pr[u] / len(out[u])
                for v in out[u]:
                    new[v] += share
        if sum(abs(new[v] - pr[v]) for v in entities) < tol:
            pr = new; break
        pr = new
    return pr

def core_numbers(entities, und):
    deg = {v: len(und[v]) for v in entities}
    core, remaining = {}, set(entities)
    k = 0
    while remaining:
        # peel all nodes with degree <= k iteratively (standard k-core peeling)
        changed = True
        while changed:
            changed = False
            for v in list(remaining):
                if deg[v] <= k:
                    core[v] = k; remaining.discard(v); changed = True
                    for w in und[v]:
                        if w in remaining: deg[w] -= 1
        k += 1
    return core

def articulation_points_bruteforce(entities, und):
    def components(nodes, adj):
        seen, n = set(), 0
        for s in nodes:
            if s in seen: continue
            n += 1; stack = [s]; seen.add(s)
            while stack:
                for w in adj[stack.pop()]:
                    if w in nodes and w not in seen:
                        seen.add(w); stack.append(w)
        return n
    base = components(set(entities), und)
    return {v for v in entities if components(set(entities) - {v}, und) > base}

def competitions_rank(values):
    order = sorted(values, key=lambda v: -values[v])
    ranks, last_val, last_rank = {}, None, 0
    for i, v in enumerate(order, start=1):
        if values[v] != last_val:
            last_rank, last_val = i, values[v]
        ranks[v] = last_rank
    return ranks

def score_model(name, spec):
    entities, edges = spec["entities"], spec["edges"]
    N, dedup, out, inn, und = build(entities, edges)
    den = max(N - 1, 1)
    deg_c = {v: len(und[v]) / den for v in entities}
    in_c = {v: len(inn[v]) / den for v in entities}
    out_c = {v: len(out[v]) / den for v in entities}
    bet = betweenness_undirected(entities, und)
    harm_raw = harmonic(entities, und)
    harm_c = {v: harm_raw[v] / den for v in entities}
    pr = pagerank(entities, out)
    core = core_numbers(entities, und)
    cut = articulation_points_bruteforce(entities, und)
    peak = max(pr.values(), default=1) or 1
    score = {v: 100 * (0.30 * deg_c[v] + 0.25 * in_c[v] + 0.25 * bet[v] + 0.20 * pr[v] / peak)
             for v in entities}
    ranks = competitions_rank(score)
    max_core = max(core.values(), default=0)
    max_pr_rank = competitions_rank(pr)
    rows = []
    for v in entities:
        roles = []
        if len(und[v]) == 0: roles.append("Isolated")
        if len(und[v]) == 1: roles.append("Leaf")
        if len(und[v]) >= 3: roles.append("Hub")
        if len(inn[v]) >= 2: roles.append("Authority/Reference")
        if max_pr_rank[v] <= 2: roles.append("High PageRank")
        if len(out[v]) >= 2: roles.append("Dependent")
        if bet[v] >= 0.20: roles.append("Bridge")
        if v in cut: roles.append("Articulation Point")
        if core[v] == max_core and max_core > 0: roles.append("Structural Core")
        rows.append({
            "model": name, "entity": v, "raw_relationships": sum(1 for a, b in dedup if a == v or b == v),
            "unique_degree": len(und[v]), "in_degree": len(inn[v]), "out_degree": len(out[v]),
            "degree_centrality": round(deg_c[v], 4), "in_centrality": round(in_c[v], 4),
            "out_centrality": round(out_c[v], 4), "betweenness": round(bet[v], 4),
            "harmonic": round(harm_c[v], 4), "pagerank": round(pr[v], 4),
            "core_number": core[v], "articulation": v in cut,
            "score": round(score[v], 2), "rank": ranks[v], "roles": "; ".join(roles),
        })
    rows.sort(key=lambda r: (r["rank"], r["entity"]))
    return {"n_entities": N, "n_edges_directed_unique": len(dedup),
            "self_loops": 0, "components": 1 if entities else 0, "rows": rows}

def main():
    results = {name: score_model(name, spec) for name, spec in MODELS.items()}
    for name, res in results.items():
        print(f"\n=== {name.upper()}  N={res['n_entities']}  directed FK edges={res['n_edges_directed_unique']} ===")
        print(f"{'Entity':<18}{'Raw':>4}{'Deg':>4}{'In':>3}{'Out':>4}{'Betw':>7}{'Harm':>7}{'PR':>7}{'Core':>5}{'Cut':>5}{'Score':>8}{'Rk':>4}  Roles")
        for r in res["rows"]:
            print(f"{r['entity']:<18}{r['raw_relationships']:>4}{r['unique_degree']:>4}{r['in_degree']:>3}{r['out_degree']:>4}"
                  f"{r['betweenness']:>7.3f}{r['harmonic']:>7.3f}{r['pagerank']:>7.3f}{r['core_number']:>5}"
                  f"{'YES' if r['articulation'] else '-':>5}{r['score']:>8.2f}{r['rank']:>4}  {r['roles']}")
    with open("centrality.json", "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
    with open("centrality.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(next(iter(results.values()))["rows"][0].keys()))
        w.writeheader()
        for res in results.values():
            w.writerows(res["rows"])
    print("\nwrote centrality.json, centrality.csv")

if __name__ == "__main__":
    main()
