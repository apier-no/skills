# Agent skills for Norwegian company data

Three skills for AI agents that work with Norwegian companies. Each one is a `SKILL.md` file that tells an agent which [Apier](https://www.apier.no) calls to make and how to read the answers. They are for developers whose agents check customers and suppliers in Norway, compare a signature block with the register, or keep track of filing dates.

## Install

```bash
npx skills add apier-no/skills
```

## The skills

| Skill | Use it when | Folder |
| --- | --- | --- |
| `check-norwegian-company-status` | You need to know if a company is registered and active, or bankrupt or dissolved | [skills/check-norwegian-company-status](skills/check-norwegian-company-status) |
| `read-norwegian-signing-rules` | You want the register's coded signing rules (signaturrett and prokura) and the role holders | [skills/read-norwegian-signing-rules](skills/read-norwegian-signing-rules) |
| `list-norwegian-filing-deadlines` | You need the filings a company owes (MVA, A-melding, skattemelding, årsregnskap) and their due dates | [skills/list-norwegian-filing-deadlines](skills/list-norwegian-filing-deadlines) |

## Try a call without a key

```bash
curl https://www.apier.no/api/v1/sandbox/public/company/999999999/verify
```

The answer is about a synthetic company, "Apier Public Sandbox AS". It has `verification_status` set to `pass`, and `is_sandbox` set to `true` under `_meta`.

Filing obligations and deadlines by company form need no key either. For live register data without a key, call `https://www.apier.no/api/v1/showcase/company/982463718/verify`. It answers for Telenor, one of three companies open this way. Calls about any other company need an API key, and those calls are prepaid. Prices are at https://www.apier.no/api/v1/pricing.

## What the answers do not cover

- The company status is what the company register (Enhetsregisteret) held when Apier last fetched it; `_meta.data_freshness` gives that time. It is not a credit check, an ownership check or an identity check.
- The signing rules are the register's rules and role holders. They do not say if a given person may sign a given document. Board resolutions and other internal mandates are not in the register.
- Apier does not submit filings to government. Some obligations depend on facts about the company that its form alone does not settle.

## Where the files come from

The files in `skills/` are copied byte for byte from [apier.no](https://www.apier.no/.well-known/agent-skills/index.json) by `scripts/sync.mjs`, which compares each one with the SHA-256 digest in that index. Changes start on apier.no, so a pull request that edits a `SKILL.md` here fails its check.

## Links

- Apier: https://www.apier.no
- MCP server setup: https://www.apier.no/docs/mcp
- The npm proxy for local MCP clients: https://github.com/apier-no/apier-mcp

## Licence

[MIT-0](LICENSE). You may use, change and share the skills, and you do not have to credit Apier.
