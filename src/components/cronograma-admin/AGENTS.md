# Cronograma admin

- Inactive-unit automations remain read-only and display blocked status regardless of their legacy activity flag; unit eligibility comes from `unidades.ativo`, and mutation guards preserve the database protection, because historical schedules must not invite edits, deletion or reactivation.- Automations of deactivated units removed by the owner's explicit request are kept in service-only `*_arquivo_inativas` tables; restore from there instead of recreating by hand, because the live rows and their change history no longer exist.
