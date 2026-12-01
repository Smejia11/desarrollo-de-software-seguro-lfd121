const vm = require('node:vm');

function regexConTimeout(patron, { timeoutMs = 50, maxLength = 1000, onTimeout } = {}) {
  if (!(patron instanceof RegExp)) throw new TypeError('patron debe ser un RegExp');
  if (patron.global || patron.sticky) throw new TypeError('No uses las banderas g ni y: guardan estado en lastIndex');

  const script = new vm.Script('re.test(texto)');
  const contexto = vm.createContext({ re: patron, texto: '' });

  return (valor, meta) => {
    if (typeof valor !== 'string') throw new Error('Debe ser texto');
    if (valor.length > maxLength) throw new Error(`Máximo ${maxLength} caracteres`);

    contexto.texto = valor;
    let coincide;
    try {
      coincide = script.runInContext(contexto, { timeout: timeoutMs });
    } catch (e) {
      if (e.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT') {
        onTimeout?.({ patron: patron.source, largo: valor.length, campo: meta?.path });
        throw new Error('La validación tardó demasiado');
      }
      throw e;
    }
    if (!coincide) throw new Error('Formato inválido');
    return true;
  };
}

module.exports = { regexConTimeout };
