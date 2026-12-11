import { useState } from 'react';
import { NOTA_MAXIMA, NOTA_MINIMA } from '../../constants/estados';

/**
 * Campo de nota que confirma al salir o con Enter, y descarta con Escape.
 * El padre lo remonta (key) cuando cambia la nota guardada.
 */
const NotaInput = ({ nota, disabled, label, onCommit }) => {
    const original = nota == null ? '' : String(nota);
    const [valor, setValor] = useState(original);

    // onCommit resuelve false si la nota es inválida o el servidor la rechaza
    const confirmar = async () => {
        if (valor.trim() === original) return;
        const aceptado = await onCommit(valor);
        if (!aceptado) setValor(original);
    };

    return (
        <input
            type="number"
            inputMode="numeric"
            min={NOTA_MINIMA}
            max={NOTA_MAXIMA}
            step={1}
            className="control nota-input num"
            placeholder="—"
            aria-label={label}
            value={valor}
            disabled={disabled}
            onChange={(e) => setValor(e.target.value)}
            onBlur={confirmar}
            onKeyDown={(e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    e.currentTarget.blur();
                } else if (e.key === 'Escape') {
                    setValor(original);
                }
            }}
        />
    );
};

export default NotaInput;
