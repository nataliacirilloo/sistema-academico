import { useState } from 'react';
import { BadgeCheck, FileSpreadsheet } from 'lucide-react';
import LogoGemini from '../ui/LogoGemini';
import BuscadorPlanIa from './BuscadorPlanIa';
import PlanUpload from './PlanUpload';
import PlanesBaseQuickStart from './PlanesBaseQuickStart';

const PESTANIAS = [
    { id: 'ia', label: 'Gemini', tono: 'gemini' },
    { id: 'excel', label: 'Excel', tono: 'menta', icono: FileSpreadsheet },
    { id: 'verificados', label: 'Verificados', tono: 'celeste', icono: BadgeCheck },
];

/** Contenido del modal "Importar plan": una tarjeta por cada forma de cargar el plan. */
const ImportarPlan = ({ carreras, carreraActualId, onImported }) => {
    const [pestania, setPestania] = useState('ia');

    return (
        <>
            <div className="origen-plan" role="radiogroup" aria-label="Origen del plan">
                {PESTANIAS.map(({ id, label, tono, icono }) => {
                    const Icono = icono;
                    return (
                        <label key={id} className={`origen-plan__opcion origen-plan__opcion--${tono} ${pestania === id ? 'is-active' : ''}`}>
                            <input type="radio" name="origen-plan" value={id} checked={pestania === id} onChange={() => setPestania(id)} />
                            <span className="origen-plan__icono">
                                {Icono ? <Icono size={22} aria-hidden="true" /> : <LogoGemini size={22} />}
                            </span>
                            {label}
                        </label>
                    );
                })}
            </div>
            {pestania === 'ia' && <BuscadorPlanIa carreras={carreras} onImported={onImported} />}
            {pestania === 'excel' && (
                <PlanUpload carreras={carreras} carreraActualId={carreraActualId} onImported={onImported} />
            )}
            {pestania === 'verificados' && <PlanesBaseQuickStart carreras={carreras} onImported={onImported} />}
        </>
    );
};

export default ImportarPlan;
