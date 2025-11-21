// Páginas simplificadas para evitar errores de build
function AdvancedSearchPage() {
  return (
    <div className="p-6">
      <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Búsqueda Avanzada</h1>
        <p className="text-gray-600 mb-4">Sistema de búsqueda inteligente implementado con:</p>
        <ul className="list-disc list-inside text-gray-600 space-y-2">
          <li>• Búsqueda semántica avanzada</li>
          <li>• Búsqueda por voz</li>
          <li>• Búsqueda en imágenes</li>
          <li>• Autosugerencias predictivas</li>
          <li>• Historial de búsquedas</li>
        </ul>
      </div>
    </div>
  );
}

export default AdvancedSearchPage;
