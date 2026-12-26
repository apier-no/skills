---
name: read-norwegian-signing-rules
description: "Read the register's coded signing rules for a Norwegian company (signaturrett and prokura from Brønnøysundregistrene) with Apier's MCP tools or REST API. Use it to compare a signature block or a stated mandate with what the register holds. The answer is rules and role holders, never a yes or no on signing."
---

# Read the register's coded signing rules for a Norwegian company

Use this when a contract, a signature block or another agent states who signs for a Norwegian company and you need the register's own rules to compare with. The rules are signaturrett and prokura as registered at Brønnøysundregistrene.

## Steps

1. Check the company's status first. The signing rules answer ignores bankruptcy and dissolution, so read the status before you rely on a rule.

   ```json
   {"name":"get_company_verification","arguments":{"org_number":"818000006"}}
   ```

   REST: `GET /api/v1/company/{org}/verify`.

2. Read the signing rules:

   ```json
   {"name":"get_company_authority","arguments":{"org_number":"818000006"}}
   ```

   REST: `GET /api/v1/company/{org}/authority`. The number `818000006` is a sandbox fixture; use the real number with a real key.

3. Read `classification`:
   - `sole`: one role signs alone.
   - `joint`: several roles must sign together.
   - `by_role`: there are several alternative combinations.
   - `prokura_only`: no signaturrett is registered, but prokura is.
   - `no_authority`: neither is registered.
   - `unknown`: the lookup was refused or unreadable, the rule could not be read, or the register reports no rule for a lookup while role holders are on record for it.

   `combinations` lists the role combinations that sign. `signaturrett_holders` and `prokura_holders` list the people who hold those roles, by name and role code. When `kombinasjon_available` is `false`, the live lookup was unreachable and the classification is `unknown`; the role holders are still listed.

4. Do the comparison yourself. Apier returns the register's coded signing rules for the company and the role holders, as the register has them. It does not say whether a given person may sign a given document. Internal authority, such as a board resolution or a stillingsfullmakt, is not in the register and not in the answer.

5. If you need a record of what you read, ask the REST endpoint for a signed receipt: `GET /api/v1/company/{org}/authority?certificate=true`. The MCP tool has no such argument. Anyone can check a receipt later, free and without a key:

   ```json
   {"name":"check_receipt","arguments":{"receipt":"eyJhbGciOiJFZERTQSJ9..c2lnbmF0dXJl","payload":{}}}
   ```

   `receipt` is the certificate's `signature` field, unchanged (the value above only shows its shape). `payload` is the certificate without that field. REST: `POST /api/v1/public/receipts/verify`.

## Try it without a key

`GET /api/v1/sandbox/public/company/999999999/authority` answers for a synthetic company with no credential.

## Errors

`VALIDATION_FAILED` means the number is not nine digits or fails the MOD-11 check. `NOT_FOUND` and `ENTITY_REMOVED` mean the register has no such company or has deleted it. `UPSTREAM_UNAVAILABLE` means the register did not answer; retry later.

## Access

- MCP endpoint: `https://www.apier.no/api/mcp` (Streamable HTTP). `initialize` and `tools/list` need no credential. Setup per client: https://www.apier.no/docs/mcp
- REST: the paths in this file are relative to `https://www.apier.no`. The OpenAPI description is at https://www.apier.no/openapi.json
- A keyed call sends `Authorization: Bearer <api key>`. You create a key yourself: https://www.apier.no/docs/authentication
- Without a key, the MCP company tools that have a sandbox mirror accept the sandbox bearer `apier_sandbox_test_<suffix>` (pick any suffix) and answer from synthetic fixtures. `GET /api/v1/sandbox/fixtures` lists the fixture companies. `search_companies` has no mirror and answers `SANDBOX_TOOL_UNAVAILABLE` under that bearer.
- Keyed calls are prepaid and metered. `get_pricing` or `GET /api/v1/pricing` returns the prices.
