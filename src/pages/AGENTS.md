# Pages

- Encerramento Técnico replacement history is written only by a server-side BEFORE INSERT trigger that validates same unit/coordinator/date; the page must not call the archive function or write history, because public submissions cannot be trusted to create history.
- Public Encerramento Técnico writes go only through the encerramento-tecnico-publico function (signed short-lived token, server validation, server-chosen replacement); anon has no table or RPC access, because browser data cannot be trusted.
