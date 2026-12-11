import { FilterX, Search } from 'lucide-react';
import Button from '../ui/Button';
import Select from '../ui/Select';
import { ESTADOS, ORDEN_ESTADOS } from '../../constants/estados';
import { FILTROS_INICIALES } from '../../constants/filtros';
import { formatearAnio, formatearCuatrimestre } from '../../utils/formato';

const MateriaFilters = ({ filtros, onChange, anios, cuatrimestres }) => {
    const actualizar = (campo) => (e) => onChange({ ...filtros, [campo]: e.target.value });
    const hayFiltros = Object.values(filtros).some(Boolean);

    return (
        <div className="materia-filters" role="search">
            <div className="field materia-filters__search">
                <label className="field__label" htmlFor="buscar-materia">Buscar</label>
                <div className="search-control">
                    <Search size={16} aria-hidden="true" />
                    <input
                        id="buscar-materia"
                        type="search"
                        className="control"
                        placeholder="Nombre o código"
                        value={filtros.texto}
                        onChange={actualizar('texto')}
                    />
                </div>
            </div>
            <Select label="Año" value={filtros.anio} onChange={actualizar('anio')}>
                <option value="">Todos</option>
                {anios.map((anio) => <option key={anio} value={anio}>{formatearAnio(anio)}</option>)}
            </Select>
            <Select label="Cuatrimestre" value={filtros.cuatrimestre} onChange={actualizar('cuatrimestre')}>
                <option value="">Todos</option>
                {cuatrimestres.map((c) => <option key={c} value={c}>{formatearCuatrimestre(c)}</option>)}
            </Select>
            <Select label="Estado" value={filtros.estado} onChange={actualizar('estado')}>
                <option value="">Todos</option>
                {ORDEN_ESTADOS.map((estado) => <option key={estado} value={estado}>{ESTADOS[estado].label}</option>)}
            </Select>
            <Button
                variant="ghost"
                icon={FilterX}
                className="materia-filters__clear"
                disabled={!hayFiltros}
                onClick={() => onChange(FILTROS_INICIALES)}
            >
                Limpiar
            </Button>
        </div>
    );
};

export default MateriaFilters;
