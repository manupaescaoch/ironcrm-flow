// Executar SOMENTE no Mac do responsável, nunca no sandbox Lovable.
import { spawnSync } from 'node:child_process';
import { prepararCadastroES256 } from './cadastro-es256';

if (process.platform !== 'darwin' || process.env.AGW_URL || process.env.AGW_TOKEN || !process.argv.includes('--local-fora-lovable')) {
  console.error('Interrompido: exige Mac local, fora do Lovable, e confirmação --local-fora-lovable.');
  process.exit(1);
}
if (spawnSync('/usr/bin/test', ['-x', '/usr/bin/pbcopy'], { stdio: 'ignore' }).status !== 0) {
  console.error('Interrompido: área de transferência indisponível.');
  process.exit(1);
}
try {
  const publico = await prepararCadastroES256(async valor => {
    const r = spawnSync('/usr/bin/pbcopy', [], { input: valor, stdio: ['pipe', 'ignore', 'ignore'], timeout: 5000 });
    if (r.error || r.status !== 0) throw new Error('copia_recusada');
  });
  console.log(JSON.stringify(publico, null, 2));
  console.error('Privada copiada. Cole SOMENTE na Secret do CRM; depois limpe a área de transferência.');
} catch {
  spawnSync('/usr/bin/pbcopy', [], { input: '', stdio: ['pipe', 'ignore', 'ignore'], timeout: 5000 });
  console.error('Geração interrompida; nenhum material privado foi exibido.');
  process.exit(1);
}
