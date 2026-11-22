// Presentation safety boundary, not authorization: hosted RLS remains authoritative.
// No switch exists to enable writes against the shared production backend.
export const BLOQUEIO_OPERACIONAL = 'Gravação bloqueada: ambiente de teste sem isolamento comprovado.';

function bloqueado() {
  const result = { data: null, error: new Error(BLOQUEIO_OPERACIONAL), count: null };
  const promise = Promise.resolve(result);
  const chain: object = new Proxy({}, {
    get: (_target, key) => {
      if (key === 'then') return promise.then.bind(promise);
      if (key === 'catch') return promise.catch.bind(promise);
      if (key === 'finally') return promise.finally.bind(promise);
      return () => chain;
    },
  });
  return chain;
}

const mutacoes = new Set(['insert', 'update', 'upsert', 'delete']);
function tabelaConsulta<T extends object>(tabela: T): T {
  return new Proxy(tabela, {
    get(target, key, receiver) {
      if (typeof key === 'string' && mutacoes.has(key)) return bloqueado;
      const value = Reflect.get(target, key, receiver);
      if (typeof value !== 'function') return value;
      return (...args: unknown[]) => {
        const result = Reflect.apply(value, target, args);
        // Filters can return new builders; every builder must retain the guard.
        return result && typeof result === 'object' && key !== 'then' ? tabelaConsulta(result) : result;
      };
    },
  });
}

export function clienteOperacionalConsulta<T extends object>(client: T): T {
  return new Proxy(client, {
    get(target, key, receiver) {
      if (key === 'rpc') return bloqueado;
      if (key === 'functions') return { invoke: async () => ({ data: null, error: new Error(BLOQUEIO_OPERACIONAL) }) };
      // Even signed links are withheld until storage isolation is homologated.
      if (key === 'storage') return { from: () => new Proxy({}, { get: () => bloqueado }) };
      if (key === 'auth') {
        const auth = Reflect.get(target, key, receiver);
        if (!auth || typeof auth !== 'object') return auth;
        return new Proxy(auth, { get(authTarget, authKey) {
          if (!['getUser', 'getSession'].includes(String(authKey))) return bloqueado;
          const value = Reflect.get(authTarget, authKey);
          return typeof value === 'function' ? value.bind(authTarget) : value;
        } });
      }
      const value = Reflect.get(target, key, receiver);
      if (key === 'from' && typeof value === 'function') return (...args: unknown[]) => tabelaConsulta(Reflect.apply(value, target, args));
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}