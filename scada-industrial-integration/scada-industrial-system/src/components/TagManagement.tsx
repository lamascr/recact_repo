import React from 'react';
import { Tags, Plus, Search, Filter } from 'lucide-react';

const TagManagement: React.FC = () => {
  // Datos simulados
  const tags = [
    { id: '1', name: 'TEMPERATURE_001', device: 'PLC_01', value: 24.5, unit: '°C', quality: 'Good', type: 'AI' },
    { id: '2', name: 'PRESSURE_001', device: 'PLC_01', value: 145.2, unit: 'psi', quality: 'Good', type: 'AI' },
    { id: '3', name: 'VALVE_STATE', device: 'PLC_02', value: 1, unit: '', quality: 'Good', type: 'DO' },
    { id: '4', name: 'FLOW_RATE', device: 'PLC_03', value: 67.8, unit: 'L/min', quality: 'Good', type: 'AI' },
    { id: '5', name: 'MOTOR_STATUS', device: 'PLC_04', value: 1, unit: '', quality: 'Bad', type: 'DI' },
  ];

  return (
    <div className="flex-1 overflow-auto bg-gray-900 p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Gestión de Tags</h1>
          <p className="text-gray-400 mt-1">Administre puntos de datos y variables del sistema</p>
        </div>
        <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2">
          <Plus className="w-5 h-5" />
          <span>Nuevo Tag</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total Tags</p>
              <p className="text-2xl font-bold text-white">{tags.length}</p>
            </div>
            <Tags className="w-8 h-8 text-blue-500" />
          </div>
        </div>
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Analógicos</p>
              <p className="text-2xl font-bold text-green-500">{tags.filter(t => t.type === 'AI').length}</p>
            </div>
            <Tags className="w-8 h-8 text-green-500" />
          </div>
        </div>
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Digitales</p>
              <p className="text-2xl font-bold text-yellow-500">{tags.filter(t => t.type === 'DI').length}</p>
            </div>
            <Tags className="w-8 h-8 text-yellow-500" />
          </div>
        </div>
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Salidas</p>
              <p className="text-2xl font-bold text-purple-500">{tags.filter(t => t.type === 'DO').length}</p>
            </div>
            <Tags className="w-8 h-8 text-purple-500" />
          </div>
        </div>
      </div>

      <div className="bg-gray-800 rounded-lg border border-gray-700">
        <div className="p-6 border-b border-gray-700">
          <h2 className="text-xl font-semibold text-white">Lista de Tags</h2>
        </div>
        <div className="p-6">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="text-left text-gray-400 pb-3">Tag</th>
                  <th className="text-left text-gray-400 pb-3">Dispositivo</th>
                  <th className="text-left text-gray-400 pb-3">Valor</th>
                  <th className="text-left text-gray-400 pb-3">Calidad</th>
                  <th className="text-left text-gray-400 pb-3">Tipo</th>
                </tr>
              </thead>
              <tbody>
                {tags.map((tag) => (
                  <tr key={tag.id} className="border-b border-gray-700">
                    <td className="py-3 text-white">{tag.name}</td>
                    <td className="py-3 text-gray-300">{tag.device}</td>
                    <td className="py-3 text-blue-400 font-mono">
                      {tag.value}{tag.unit}
                    </td>
                    <td className="py-3">
                      <span className={`px-2 py-1 rounded text-xs ${
                        tag.quality === 'Good' ? 'bg-green-600 text-green-100' : 'bg-red-600 text-red-100'
                      }`}>
                        {tag.quality}
                      </span>
                    </td>
                    <td className="py-3">
                      <span className="px-2 py-1 bg-blue-600 text-white text-xs rounded">
                        {tag.type}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TagManagement;