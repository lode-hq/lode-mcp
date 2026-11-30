# Docker MCP Catalog entry

Lode's catalog entry is already submitted: docker/mcp-registry PR #7526 ("Add Lode remote MCP server", from the Paul-Lode fork, opened 22-11-2026), waiting for the Docker team's review.

`lode/` here mirrors that entry in the format docker/mcp-registry's CONTRIBUTING.md asks for a remote server (`server.yaml`, `tools.json` always `[]`, `readme.md`), with one proposed change: the address carries `?src=docker` so calls from the catalog can be tagged once that channel code is approved. Copy it into the PR's `servers/lode/` only after that approval.
