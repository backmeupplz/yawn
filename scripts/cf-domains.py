#!/usr/bin/env python3
"""Check domain availability at Cloudflare Registrar.

Usage (token is injected by vault-exec, never printed):
  node ~/code/ops/bin/vault-exec.mjs --item 'OpenClaw: cloudflare/api-token' \
    --field secret --env CF_API_TOKEN -- python3 scripts/cf-domains.py name.com name.app ...
"""
import json
import os
import sys
import urllib.request

TOKEN = os.environ["CF_API_TOKEN"]
BASE = "https://api.cloudflare.com/client/v4"


def call(method, path, body=None):
    req = urllib.request.Request(
        BASE + path,
        data=json.dumps(body).encode() if body is not None else None,
        method=method,
        headers={
            "Authorization": f"Bearer {TOKEN}",
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.load(resp)
    if not data.get("success"):
        raise RuntimeError(json.dumps(data.get("errors")))
    return data["result"]


def main():
    domains = [d.strip().lower() for d in sys.argv[1:] if d.strip()]
    if not domains:
        print("no domains given")
        return
    accounts = call("GET", "/accounts")
    account_id = accounts[0]["id"]
    rows = []
    for i in range(0, len(domains), 20):
        chunk = domains[i : i + 20]
        result = call("POST", f"/accounts/{account_id}/registrar/domain-check", {"domains": chunk})
        rows.extend(result.get("domains", []))
    for row in rows:
        if row.get("registrable"):
            price = row.get("pricing") or {}
            reg = price.get("registration_cost", "?")
            ren = price.get("renewal_cost", "?")
            tier = row.get("tier", "?")
            print(f"AVAILABLE  {row['name']:<30} tier={tier:<9} ${reg} reg / ${ren} renew")
        else:
            print(f"taken      {row['name']:<30} {row.get('reason', '')}")


if __name__ == "__main__":
    main()
