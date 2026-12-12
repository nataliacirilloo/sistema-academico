import { useState } from 'react';
import CursablesPanel from './CursablesPanel';
import HorariosPanel from './HorariosPanel';
import MateriaList from '../materias/MateriaList';

const VISTAS = [
    { id: 'plan', label: 'Plan' },
    { id: 'cursables', label: 'Disponibles' },
    { id: 'horarios', label: 'Horarios' },
];

/** Alterna entre la tabla editable del plan, las materias habilitadas y la grilla de horarios. */
const VistaPlan = ({ materias, carreraId, ...listaProps }) => {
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
            {vista === 'plan' && <MateriaList materias={materias} {...listaProps} />}
            {vista === 'cursables' && <CursablesPanel materias={materias ?? []} />}
            {vista === 'horarios' && <HorariosPanel materias={materias ?? []} carreraId={carreraId} />}
        </>
    );
};

export default VistaPlan;
