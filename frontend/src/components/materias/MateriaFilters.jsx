import { FilterX, Search } from 'lucide-react';
import Button from '../ui/Button';
import Select from '../ui/Select';
import { ESTADOS, ORDEN_ESTADOS } from '../../constants/estados';
import { FILTROS_INICIALES } from '../../constants/filtros';

const MateriaFilters = ({ filtros, onChange }) => {
    const actualizar = (campo) => (e) => onChange({ ...filtros, [campo]: e.target.value });
    const hayFiltros = Object.values(filtros).some(Boolean);

    return (
        <div className="materia-filters" role="search">
            <div className="field materia-filters__search">
                <div className="search-control">
                    <Search size={16} aria-hidden="true" />
                    <input
                        id="buscar-materia"
                        type="search"
                        className="control"
                        placeholder="Buscar..."
                        aria-label="Buscar materia"
                        value={filtros.texto}
                        onChange={actualizar('texto')}
                    />
                </div>
            </div>
            <Select aria-label="Estado" value={filtros.estado} onChange={actualizar('estado')}>
                <option value="">Estado</option>
                {ORDEN_ESTADOS.map((estado) => <option key={estado} value={estado}>{ESTADOS[estado].label}</option>)}
            </Select>
            <Button
                variant="ghost"
                icon={FilterX}
                className="materia-filters__clear"
                disabled={!hayFiltros}
                onClick={() => onChange(FILTROS_INICIALES)}
                aria-label="Limpiar filtros"
                title="Limpiar filtros"
            />
        </div>
    );
};

export default MateriaFilters;
