import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, CheckCircle, X, RefreshCw, Edit3 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface Correction {
  id: string;
  source_text: string;
  source_language: string;
  target_language: string;
  auto_translation: string;
  corrected_translation?: string;
  correction_reason?: string;
  review_status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

const SUPABASE_URL = 'https://acrbnuaggpldadqbrlzm.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjcmJudWFnZ3BsZGFkcWJybHptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxMDg2MzYsImV4cCI6MjA3NzY4NDYzNn0.-M1LUOAiDw-w52-PPewO1Mwd95Jgx0w3QVMNLAv__L4';

function PendingCorrections() {
  const [corrections, setCorrections] = useState<Correction[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editedTranslation, setEditedTranslation] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadCorrections();
  }, []);

  const loadCorrections = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/admin-panel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({
          action: 'get_pending_corrections'
        })
      });

      if (!response.ok) {
        throw new Error('Error al cargar correcciones');
      }

      const data = await response.json();
      
      if (data.success) {
        setCorrections(data.data);
      } else {
        setError('Error al cargar correcciones');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (correction: Correction) => {
    setEditingId(correction.id);
    setEditedTranslation(correction.auto_translation || '');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditedTranslation('');
  };

  const submitCorrection = async (correctionId: string) => {
    if (!editedTranslation.trim()) {
      setError('La traducción corregida no puede estar vacía');
      return;
    }

    setSubmitting(correctionId);
    setError('');
    
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/admin-panel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({
          action: 'submit_correction',
          correctionId,
          correctedTranslation: editedTranslation,
          correctionReason: 'Corrección manual realizada por administrador',
          reviewerId: 'admin'
        })
      });

      if (!response.ok) {
        throw new Error('Error al enviar corrección');
      }

      const data = await response.json();
      
      if (data.success) {
        setSuccess('Corrección enviada exitosamente');
        setEditingId(null);
        setEditedTranslation('');
        await loadCorrections(); // Recargar la lista
      } else {
        setError('Error al enviar corrección');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setSubmitting(null);
    }
  };

  const createNewCorrections = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/translation-analysis`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({
          action: 'create_correction_queue',
          minQualityThreshold: 0.5
        })
      });

      if (!response.ok) {
        throw new Error('Error al crear correcciones');
      }

      const data = await response.json();
      
      if (data.success) {
        setSuccess(`Se crearon ${data.data.totalCorrectionsCreated} correcciones para revisión`);
        await loadCorrections();
      } else {
        setError('Error al crear correcciones');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: AlertCircle },
      approved: { color: 'bg-green-100 text-green-800', icon: CheckCircle },
      rejected: { color: 'bg-red-100 text-red-800', icon: X }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    const Icon = config.icon;
    
    return (
      <Badge className={config.color}>
        <Icon className="h-3 w-3 mr-1" />
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  if (loading && corrections.length === 0) {
    return (
      <div className="flex items-center justify-center py-8">
        <RefreshCw className="h-6 w-6 animate-spin mr-2" />
        Cargando correcciones...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-medium">Correcciones Pendientes</h3>
          <p className="text-sm text-gray-500">
            {corrections.length} correcciones encontradas
          </p>
        </div>
        <div className="flex space-x-2">
          <Button onClick={loadCorrections} variant="outline" disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
          <Button onClick={createNewCorrections} disabled={loading}>
            Crear Correcciones
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">{success}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-4">
        {corrections.map((correction) => (
          <Card key={correction.id} className="border-l-4 border-l-yellow-500">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="text-sm font-medium">
                      {correction.source_language} → {correction.target_language}
                    </span>
                    {getStatusBadge(correction.review_status)}
                  </div>
                  <p className="text-xs text-gray-500">
                    {new Date(correction.created_at).toLocaleString('es-ES')}
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-sm font-medium text-gray-700">Texto Original</Label>
                <div className="mt-1 p-3 bg-gray-50 rounded-md text-sm">
                  {correction.source_text}
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-700">Traducción Automática</Label>
                <div className="mt-1 p-3 bg-blue-50 rounded-md text-sm">
                  {correction.auto_translation}
                </div>
              </div>

              {correction.correction_reason && (
                <div>
                  <Label className="text-sm font-medium text-gray-700">Razón de Corrección</Label>
                  <div className="mt-1 p-3 bg-orange-50 rounded-md text-sm">
                    {correction.correction_reason}
                  </div>
                </div>
              )}

              <div>
                <Label htmlFor={`edit-${correction.id}`} className="text-sm font-medium text-gray-700">
                  Traducción Corregida
                </Label>
                {editingId === correction.id ? (
                  <div className="mt-1 space-y-2">
                    <Textarea
                      id={`edit-${correction.id}`}
                      value={editedTranslation}
                      onChange={(e) => setEditedTranslation(e.target.value)}
                      placeholder="Escribe la traducción corregida aquí..."
                      rows={4}
                      className="resize-none"
                    />
                    <div className="flex space-x-2">
                      <Button
                        onClick={() => submitCorrection(correction.id)}
                        disabled={submitting === correction.id || !editedTranslation.trim()}
                        size="sm"
                      >
                        {submitting === correction.id ? (
                          <>
                            <RefreshCw className="h-3 w-3 mr-2 animate-spin" />
                            Enviando...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="h-3 w-3 mr-2" />
                            Enviar Corrección
                          </>
                        )}
                      </Button>
                      <Button onClick={cancelEdit} variant="outline" size="sm">
                        Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-1 p-3 bg-green-50 rounded-md text-sm">
                    {correction.corrected_translation || 'Sin corrección'}
                  </div>
                )}
              </div>

              {editingId !== correction.id && correction.review_status === 'pending' && (
                <div className="flex justify-end pt-2 border-t">
                  <Button onClick={() => startEdit(correction)} size="sm">
                    <Edit3 className="h-3 w-3 mr-2" />
                    Editar Corrección
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}

        {corrections.length === 0 && !loading && (
          <Card>
            <CardContent className="py-8 text-center">
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                ¡No hay correcciones pendientes!
              </h3>
              <p className="text-gray-500 mb-4">
                Todas las traducciones están al día. Puedes crear nuevas correcciones analizando el sistema.
              </p>
              <Button onClick={createNewCorrections}>
                Analizar Sistema para Correcciones
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

export default PendingCorrections;
