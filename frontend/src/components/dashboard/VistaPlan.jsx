import { useState } from 'react';
import CursablesPanel from './CursablesPanel';
import MateriaList from '../materias/MateriaList';

const VISTAS = [
    { id: 'plan', label: 'Plan completo' },
    { id: 'cursables', label: '¿Qué puedo cursar?' },
];

/** Alterna entre la tabla editable del plan y el filtro rápido de materias habilitadas. */
const VistaPlan = ({ materias, ...listaProps }) => {
    const [vista, setVista] = useState('plan');

    return (
        <>
            <div className="segmented vista-plan" role="radiogroup" aria-label="Vista del plan">
                {VISTAS.map(({ id, label }) => (
                    <label key={id} className={`segmented__option ${vista === id ? 'is-active' : ''}`}>
                        <input type="radio" name="vista-plan" value={id} checked={vista === id} onChange={() => setVista(id)} />
                        {label}
                    </label>
                ))}
            </div>
            {vista === 'plan'
                ? <MateriaList materias={materias} {...listaProps} />
                : <CursablesPanel materias={materias ?? []} />}
        </>
    );
};

export default VistaPlan;
