---
name: list-norwegian-filing-deadlines
description: "List the filing obligations and deadlines of a Norwegian company or company form (MVA, A-melding, skattemelding, årsregnskap) with Apier's MCP tools or REST API. Use it to answer what a company has to file and when. Apier does not submit filings to government."
---

# List filing obligations and deadlines for a Norwegian company

Use this to answer which filings a Norwegian company owes and when they are due. Apier does not submit filings to government.

## By company form, without a key

1. The obligations of a company form (`AS`, `ENK`, `ANS`, `DA` or `NUF`):

   ```json
   {"name":"get_public_obligations","arguments":{"entity_type":"AS"}}
   ```

   REST: `GET /api/v1/public/obligations?entity_type=AS`. When an obligation has `tier_2_required: true`, it depends on facts about the specific company, so the form alone does not settle it.

2. The filing calendar for one year:

   ```json
   {"name":"get_public_deadlines","arguments":{"year":2026}}
   ```

   REST: `GET /api/v1/public/deadlines?year=2026`. `year` is optional (2020 to 2100) and defaults to the current year in Europe/Oslo. Each entry has `obligation_id`, `period`, `deadline`, `legal_reference` and `applies_to_entity_types`. `adjusted_from` holds the original date when a deadline was moved, otherwise `null`.

## For one company, with a key

3. The rules evaluated for the company:

   ```json
   {"name":"get_company_obligations","arguments":{"org_number":"818000006"}}
   ```

   REST: `GET /api/v1/company/{org}/obligations`. Each rule has an `evaluation_result`: `applicable`, `not_applicable` or `insufficient_data`. Read `insufficient_data` as unknown, never as a no.

4. The company's deadlines for the coming months:

   ```json
   {"name":"get_company_deadlines","arguments":{"org_number":"818000006","horizon_months":12}}
   ```

   REST: `GET /api/v1/company/{org}/deadlines?horizon_months=12`. `horizon_months` is optional (1 to 60, default 12). Each entry has `obligation_id`, `period_label` and `due_at`.

The two calendars use different ids. The public calendar has one id per period, such as `mva-termin-4-2026`. The company tools use rule ids, such as `MVA_FILING_BIMONTHLY`.

## Try the company calls without a key

`GET /api/v1/sandbox/public/company/999999999/obligations` and `GET /api/v1/sandbox/public/company/999999999/deadlines` answer for a synthetic company with no credential. The sandbox uses fixed dates far in the future and ignores `horizon_months`.

## Errors

`VALIDATION_FAILED` means an argument has the wrong shape, for example an organisation number that fails the MOD-11 check or a company form outside the five listed. `NOT_FOUND` and `ENTITY_REMOVED` mean the register has no such company or has deleted it. `UPSTREAM_UNAVAILABLE` means a source did not answer; retry later.

## Access

- MCP endpoint: `https://www.apier.no/api/mcp` (Streamable HTTP). `initialize` and `tools/list` need no credential. Setup per client: https://www.apier.no/docs/mcp
- REST: the paths in this file are relative to `https://www.apier.no`. The OpenAPI description is at https://www.apier.no/openapi.json
- A keyed call sends `Authorization: Bearer <api key>`. You create a key yourself: https://www.apier.no/docs/authentication
- Without a key, the MCP company tools that have a sandbox mirror accept the sandbox bearer `apier_sandbox_test_<suffix>` (pick any suffix) and answer from synthetic fixtures. `GET /api/v1/sandbox/fixtures` lists the fixture companies. `search_companies` has no mirror and answers `SANDBOX_TOOL_UNAVAILABLE` under that bearer.
- Keyed calls are prepaid and metered. `get_pricing` or `GET /api/v1/pricing` returns the prices.
