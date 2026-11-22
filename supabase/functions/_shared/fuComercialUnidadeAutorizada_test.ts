import { notificacaoFuGrupoLiberada } from './fuComercialGrupos.ts';
Deno.test('aprovação Madalena não ativa avisos BV nem remove supressão comercial',()=>{
 const bv='f3d048da-31d7-48df-b1f1-7e2a809c9a9a',mad='b4df0ba8-7fa8-4f28-8924-d5ce6a9b50c6';
 const p={ativo:true,unidades:[bv,mad],notificacoes_ativas:true,notificacoes_unidades:[mad],inicio:'2026-11-23'} as Parameters<typeof notificacaoFuGrupoLiberada>[0];
 if(notificacaoFuGrupoLiberada(p,'2026-11-23',bv)!==false || notificacaoFuGrupoLiberada(p,'2026-11-23',mad)!==true || notificacaoFuGrupoLiberada(p,'2026-11-22',mad)!==false) throw new Error('Isolamento de ativação violado');
});