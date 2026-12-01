const path = require('node:path');
const { Worker } = require('node:worker_threads');

// Un worker dedicado a las regex. Si una se pasa del tiempo, se termina y se crea uno nuevo.
class ValidadorRegexEnWorker {
  constructor() { this.siguienteId = 0; this.pendientes = new Map(); this.cola = Promise.resolve(); this.#crearWorker(); }

  #crearWorker() {
    this.worker = new Worker(path.join(__dirname, 'regexWorker.js'));
    this.worker.on('message', ({ id, coincide }) => {
      const p = this.pendientes.get(id);
      if (p) { clearTimeout(p.timer); this.pendientes.delete(id); p.resolve(coincide); }
    });
    this.worker.on('error', (e) => this.#fallarTodo(e));
    this.worker.unref();   // después de los listeners: si no, el puerto vuelve a quedar referenciado
  }

  #fallarTodo(error) {
    for (const [id, p] of this.pendientes) { clearTimeout(p.timer); p.reject(error); }
    this.pendientes.clear();
  }

  // Las tareas se ejecutan de una en una: así un timeout solo afecta a su propia tarea
  test(patron, texto, timeoutMs) {
    const tarea = this.cola.then(() => this.#ejecutar(patron, texto, timeoutMs));
    this.cola = tarea.catch(() => {});
    return tarea;
  }

  #ejecutar(patron, texto, timeoutMs) {
    return new Promise((resolve, reject) => {
      const id = this.siguienteId++;
      const timer = setTimeout(async () => {
        this.pendientes.delete(id);
        await this.worker.terminate();                     // mata el hilo atascado en la regex
        this.#crearWorker();
        const err = new Error('La validación tardó demasiado');
        err.code = 'REGEX_TIMEOUT';
        reject(err);
      }, timeoutMs);
      this.pendientes.set(id, { resolve, reject, timer });
      this.worker.postMessage({ id, source: patron.source, flags: patron.flags, texto });
    });
  }
}

const validador = new ValidadorRegexEnWorker();

// Validador asíncrono para .custom() de express-validator
function regexConTimeoutWorker(patron, { timeoutMs = 50, maxLength = 1000, onTimeout } = {}) {
  if (!(patron instanceof RegExp)) throw new TypeError('patron debe ser un RegExp');
  if (patron.global || patron.sticky) throw new TypeError('No uses las banderas g ni y');

  return async (valor, meta) => {
    if (typeof valor !== 'string') throw new Error('Debe ser texto');
    if (valor.length > maxLength) throw new Error(`Máximo ${maxLength} caracteres`);
    try {
      if (!(await validador.test(patron, valor, timeoutMs))) throw new Error('Formato inválido');
      return true;
    } catch (e) {
      if (e.code === 'REGEX_TIMEOUT') onTimeout?.({ patron: patron.source, largo: valor.length, campo: meta?.path });
      throw e;
    }
  };
}

module.exports = { regexConTimeoutWorker };
