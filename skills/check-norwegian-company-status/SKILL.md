---
name: check-norwegian-company-status
description: "Check whether a Norwegian company is registered and active, from its nine-digit organisation number or its name, with Apier's MCP tools or REST API. Use it before you rely on a Norwegian company as a customer, supplier or counterparty."
---

# Check a Norwegian company's status

Use this when you need to know whether a Norwegian company exists and is active. The data is read from Enhetsregisteret at Brønnøysundregistrene.

## Steps

1. Get the nine-digit organisation number. If you only have a name, search for it:

   ```json
   {"name":"search_companies","arguments":{"name":"Nordic Widgets"}}
   ```

   REST: `GET /api/v1/company/search?name=Nordic%20Widgets`. The answer has up to ten candidates, each with `name`, `org_number`, `org_form`, `municipality` and `status`. Leave the legal form out of the name (search "Nordic Widgets", not "Nordic Widgets AS"). Never guess a number. The search needs an API key.

2. Ask for the status:

   ```json
   {"name":"get_company_verification","arguments":{"org_number":"818000006"}}
   ```

   REST: `GET /api/v1/company/{org}/verify`. The number `818000006` is a sandbox fixture; use the real number with a real key.

3. Read `verification_status`:
   - `pass`: the company is active and a signing authority (signaturrett, prokura or innehaver) is registered.
   - `fail`: the company is not active (konkurs, avvikling or oppløst). `fail_reason` says which.
   - `unknown`: the status could not be determined, or the company is active and no signing authority is visible. Treat it as unknown, never as a no.

   `signals` holds the seven checks behind the status. Each is `true`, `false` or `null`, and `null` means unknown.

4. If you need every check as its own result, ask for the check bundle:

   ```json
   {"name":"get_company_verification","arguments":{"org_number":"818000006","mode":"checks"}}
   ```

   REST: `GET /api/v1/company/{org}/checks`.

## Try it without a key

- `GET /api/v1/sandbox/public/company/999999999/verify` answers for a synthetic company with no credential.
- `GET /api/v1/showcase/company/{org}/verify` answers with live register data for three companies: Equinor (923609016), Telenor (982463718) and Norsk Hydro (914778271).

## Errors

`VALIDATION_FAILED` means the number is not nine digits or fails the MOD-11 check: correct it, do not retry it. `NOT_FOUND` and `ENTITY_REMOVED` mean the register has no such company or has deleted it. `UPSTREAM_UNAVAILABLE` means the register did not answer; retry later.

## What the answer does not cover

The status is what the register held when you called. It is not a credit check, an ownership check or an identity check of any person. For the signing rules, use the skill `read-norwegian-signing-rules`.

## Access

- MCP endpoint: `https://www.apier.no/api/mcp` (Streamable HTTP). `initialize` and `tools/list` need no credential. Setup per client: https://www.apier.no/docs/mcp
- REST: the paths in this file are relative to `https://www.apier.no`. The OpenAPI description is at https://www.apier.no/openapi.json
- A keyed call sends `Authorization: Bearer <api key>`. You create a key yourself: https://www.apier.no/docs/authentication
- Without a key, the MCP company tools that have a sandbox mirror accept the sandbox bearer `apier_sandbox_test_<suffix>` (pick any suffix) and answer from synthetic fixtures. `GET /api/v1/sandbox/fixtures` lists the fixture companies. `search_companies` has no mirror and answers `SANDBOX_TOOL_UNAVAILABLE` under that bearer.
- Keyed calls are prepaid and metered. `get_pricing` or `GET /api/v1/pricing` returns the prices.
