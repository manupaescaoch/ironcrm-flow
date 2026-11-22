import { nomeResponsavelFu, destinoTecnicoSingular } from './fuResponsavel.ts';
const assert=(v:boolean)=>{if(!v)throw new Error('Responsável inválido');};
Deno.test('unlinked names or wrong role cannot identify a responsible',()=>{
 assert(nomeResponsavelFu('GERENTE INVENTADO',[{nome:'REAL',user_id:'a'}],[])===null);
 assert(nomeResponsavelFu(null,[{nome:'SEM VÍNCULO',user_id:null}],[{user_id:'a'}])===null);
});
Deno.test('ambiguity retains no automatic named assignment',()=>{
 assert(nomeResponsavelFu('[GERENTE]',[{nome:'A',user_id:'a'},{nome:'B',user_id:'b'}],[{user_id:'a'},{user_id:'b'}])===null);
});
Deno.test('persisted assignment selects eligible person and repeated staff rows do not create ambiguity',()=>{
 const staff=[{nome:'A',user_id:'a'},{nome:'A',user_id:'a'},{nome:'B',user_id:'b'}];
 assert(nomeResponsavelFu('a',staff,[{user_id:'a'},{user_id:'b'}])==='A');
 assert(nomeResponsavelFu(null,staff,[{user_id:'a'}])==='A');
});

Deno.test('M+7/M+21 destinations are COORDENADOR singular, never plural fallback',()=>{
 assert(destinoTecnicoSingular('COORDENADOR | MADALENA'));
 assert(destinoTecnicoSingular('COORDENADOR | BOA VIAGEM'));
 assert(destinoTecnicoSingular('COORDENADOR | SETÚBAL'));
 assert(!destinoTecnicoSingular('COORDENADORES | SETÚBAL'));
 assert(!destinoTecnicoSingular('COMERCIAL | SETÚBAL'));
 assert(!destinoTecnicoSingular(null));
});
